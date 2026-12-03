import { field, validEmail, limitedBody, formSuccess, withFormErrors, validateEvent, FormError } from "@/lib/formSubmission";
import { restaurantToday } from "@/app/reservationSchedule";
import * as Sentry from "@sentry/nextjs";
import { NextResponse } from "next/server";
import { STRAPI_URL } from "@/lib/strapi";
import { sendTransactionalEmail, submissionIdempotencyKey, transactionalEmailConfigured } from "@/lib/email";
import { inquiryEmail } from "@/lib/emailTemplates";

export const runtime = "nodejs";

type InquiryType = "contact" | "private-dining" | "franchise";
type CmsLocation = { name?: unknown; slug?: unknown; contactEmail?: unknown; privateDiningEmail?: unknown };
type CmsContent = { locations?: CmsLocation[]; settings?: { contactEmail?: unknown; franchiseEmail?: unknown } };

const FIELD_LIMITS: Record<string, number> = {
  name: 200,
  email: 320,
  phone: 100,
  subject: 200,
  message: 5000,
  eventDate: 40,
  partySize: 20,
  eventType: 200,
  targetMarket: 300,
  experience: 300,
  investmentRange: 200,
};

const TYPE_FIELDS: Record<InquiryType, string[]> = {
  contact: ["name", "email", "phone", "subject", "message"],
  "private-dining": ["name", "email", "phone", "eventDate", "partySize", "eventType", "message"],
  franchise: ["name", "email", "phone", "targetMarket", "experience", "investmentRange", "message"],
};

function text(form: FormData, name: string) { return field(form, name, FIELD_LIMITS[name] ?? 200); }

function email(value: unknown) {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  return validEmail(normalized) ? normalized : null;
}

async function getCmsContent(): Promise<CmsContent | null> {
  const response = await fetch(`${STRAPI_URL}/api/kitchen-master-content`, { cache:"no-store", signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!response?.ok) return null;
  return await response.json().catch(() => null) as CmsContent | null;
}

export const POST = withFormErrors(async (request: Request) => {
  let form: FormData;
  try { form = await (await limitedBody(request, 32_000)).formData(); } catch (error) { if (error instanceof FormError) throw error; throw new FormError("Please check your form and try again."); }
  if (field(form, "companyWebsite")) return formSuccess(request, "/pages/contact?submitted=1");
  const webhookUrl = process.env.INQUIRY_WEBHOOK_URL;
  if (!transactionalEmailConfigured() && !webhookUrl) {
    return NextResponse.json({ error:"We can’t receive inquiries right now. Please contact the restaurant directly." }, { status:503 });
  }

  const inquiryType = text(form, "inquiryType") as InquiryType;
  if (!Object.hasOwn(TYPE_FIELDS, inquiryType)) {
    return NextResponse.json({ error:"Please choose a valid inquiry type." }, { status:400 });
  }

  const values = Object.fromEntries(TYPE_FIELDS[inquiryType].map((field) => [field, text(form, field)]));
  if (!values.name || !email(values.email) || !values.message) {
    return NextResponse.json({ error:"Please complete every required field." }, { status:400 });
  }
  if (inquiryType === "private-dining" && (!values.phone || !values.eventDate || !values.partySize || !values.eventType)) {
    return NextResponse.json({ error:"Please complete every event field." }, { status:400 });
  }
  if (inquiryType === "franchise" && (!values.phone || !values.targetMarket || !values.experience || !values.investmentRange)) {
    return NextResponse.json({ error:"Please complete every franchise field." }, { status:400 });
  }
  if (inquiryType === "contact" && !values.subject) {
    return NextResponse.json({ error:"Please select a subject." }, { status:400 });
  }

  const content = await getCmsContent();
  if (!content) {
    return NextResponse.json({ error:"The requested team could not be reached." }, { status:503 });
  }

  const requestedSlug = text(form, "location");
  const location = content.locations?.find((entry) => entry.slug === requestedSlug);
  if (inquiryType === "private-dining") validateEvent(values.eventDate, values.partySize, restaurantToday(String(location?.name || requestedSlug)));
  let recipient: string | null = null;
  let locationName = "";

  if (inquiryType === "franchise") {
    if (!location || typeof location.name !== "string" || typeof location.slug !== "string") {
      return NextResponse.json({ error:"Please choose a valid restaurant location." }, { status:400 });
    }
    locationName = location.name;
    recipient = email(content.settings?.franchiseEmail) ?? email(content.settings?.contactEmail);
  } else {
    if (!location || typeof location.name !== "string" || typeof location.slug !== "string") {
      return NextResponse.json({ error:"Please choose a valid restaurant location." }, { status:400 });
    }
    locationName = location.name;
    recipient = inquiryType === "private-dining"
      ? email(location.privateDiningEmail) ?? email(location.contactEmail)
      : email(location.contactEmail);
  }

  if (!recipient) {
    return NextResponse.json({ error:"This team is temporarily unavailable. Please contact the restaurant directly." }, { status:503 });
  }

  let delivered = false;
  if (transactionalEmailConfigured()) {
    const message = inquiryEmail({ type:inquiryType, locationName, values });
    const result = await sendTransactionalEmail({
      to: recipient,
      replyTo: values.email,
      ...message,
      tags: [
        { name:"source", value:"website" },
        { name:"form", value:inquiryType },
        { name:"location", value:requestedSlug },
      ],
      idempotencyKey: submissionIdempotencyKey(inquiryType, { ...values, location:requestedSlug }),
    });
    delivered = result.ok;
  } else if (webhookUrl) {
    const outbound = new FormData();
    outbound.set("inquiryType", inquiryType);
    outbound.set("source", "website-inquiry");
    outbound.set("recipientEmail", recipient);
    if (requestedSlug) outbound.set("location", requestedSlug);
    if (locationName) outbound.set("locationName", locationName);
    for (const [field, value] of Object.entries(values)) outbound.set(field, value);
    const response = await fetch(webhookUrl, { method:"POST", body:outbound, signal: AbortSignal.timeout(20_000) }).catch(() => null);
    delivered = response?.ok ?? false;
  }

  if (!delivered) {
    Sentry.captureException(new Error("Inquiry email delivery failed"), { tags: { area: "inquiry" } });
    return NextResponse.json({ error:"Your inquiry could not be submitted." }, { status:502 });
  }

  const page = inquiryType === "private-dining" ? "private-dining" : inquiryType;
  const locationQuery = requestedSlug ? `&location=${encodeURIComponent(requestedSlug)}` : "";
  return formSuccess(request, `/pages/${page}?submitted=1${locationQuery}`);
});
