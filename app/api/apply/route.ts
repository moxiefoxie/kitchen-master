import { field, validEmail, limitedBody, validateResume, formSuccess, withFormErrors, FormError, MAX_RESUME_SIZE } from "@/lib/formSubmission";
import * as Sentry from "@sentry/nextjs";
import { NextResponse } from "next/server";
import { getCareersLocation } from "@/lib/careers";
import { attachmentDigest, sendTransactionalEmail, submissionIdempotencyKey, transactionalEmailConfigured } from "@/lib/email";
import { applicationEmail } from "@/lib/emailTemplates";

export const runtime = "nodejs";

const text = field;

export const POST = withFormErrors(async (request: Request) => {
  let form: FormData;
  try { form = await (await limitedBody(request, MAX_RESUME_SIZE + 32_000)).formData(); } catch (error) { if (error instanceof FormError) throw error; throw new FormError("Please check your application and try again."); }
  if (field(form, "companyWebsite")) return formSuccess(request, "/careers/suwanee?submitted=1");
  const webhookUrl = process.env.HIRING_WEBHOOK_URL;
  if (!transactionalEmailConfigured() && !webhookUrl) {
    return NextResponse.json({ error: "We can’t receive applications right now. Please contact the restaurant directly." }, { status: 503 });
  }

  const locationSlug = text(form, "location", 100);
  const location = await getCareersLocation(locationSlug, true).catch(() => null);
  if (!location || location.availableLocations.find(item => item.slug === locationSlug)?.comingSoon) {
    return NextResponse.json({ error: "Please choose a valid restaurant location." }, { status: 400 });
  }
  if (!location.hiringEmail) {
    return NextResponse.json({ error: `Please contact the ${location.name} team directly about applying.` }, { status: 503 });
  }

  const name = text(form, "name", 200);
  const email = text(form, "email", 320);
  const phone = text(form, "phone", 100);
  const role = text(form, "role", 200);
  const message = text(form, "message", 5000);
  if (!name || !email || !validEmail(email) || !phone || !message || !location.hiringRoles.includes(role)) {
    return NextResponse.json({ error: "Please complete every application field." }, { status: 400 });
  }

  const resume = form.get("resume");
  if (!(resume instanceof File) || resume.size === 0) {
    return NextResponse.json({ error: "Please attach a resume." }, { status: 400 });
  }
  const resumeBytes = await validateResume(resume);

  const values = { name, email, phone, role, message };
  let delivered = false;
  if (transactionalEmailConfigured()) {
    const content = resumeBytes.toString("base64");
    const emailMessage = applicationEmail({ locationName:location.name, values });
    const result = await sendTransactionalEmail({
      to: location.hiringEmail,
      replyTo: email,
      ...emailMessage,
      attachments: [{ filename:resume.name, content }],
      tags: [
        { name:"source", value:"website" },
        { name:"form", value:"careers" },
        { name:"location", value:location.slug },
      ],
      idempotencyKey: submissionIdempotencyKey("careers", {
        ...values,
        location:location.slug,
        resume:resume.name,
        resumeDigest:attachmentDigest(content),
      }),
    });
    delivered = result.ok;
  } else if (webhookUrl) {
    const outbound = new FormData();
    outbound.set("name", name);
    outbound.set("email", email);
    outbound.set("phone", phone);
    outbound.set("role", role);
    outbound.set("message", message);
    outbound.set("location", location.slug);
    outbound.set("locationName", location.name);
    outbound.set("hiringEmail", location.hiringEmail);
    outbound.set("source", "website-careers");
    outbound.set("resume", resume, resume.name);
    const response = await fetch(webhookUrl, { method: "POST", body: outbound, signal: AbortSignal.timeout(20_000) }).catch(() => null);
    delivered = response?.ok ?? false;
  }

  if (!delivered) { Sentry.captureException(new Error("Application email delivery failed"), { tags: { area: "careers" } }); return NextResponse.json({ error: "Your application could not be submitted. Please try again." }, { status: 502 }); }
  return formSuccess(request, `/careers/${location.slug}?submitted=1`);
});
