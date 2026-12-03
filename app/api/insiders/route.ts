import { validEmail, limitedBody, withFormErrors, FormError } from "@/lib/formSubmission";
import { NextResponse } from "next/server";
import { marketingEmailConfigured, subscribeMarketingContact } from "@/lib/email";

export const runtime = "nodejs";

export const POST = withFormErrors(async (request: Request) => {
  const body = await (await limitedBody(request, 2048)).json().catch(() => null) as { email?: string; preferredLocation?: string; companyWebsite?: string } | null;
  if (!body || typeof body !== "object") throw new FormError("Please provide a valid email address and restaurant.");
  if (body.companyWebsite) return NextResponse.json({ ok: true });
  const webhookUrl = process.env.INSIDERS_WEBHOOK_URL;
  if (!marketingEmailConfigured() && !webhookUrl) {
    return NextResponse.json({ error: "Signup is temporarily unavailable. Please try again later." }, { status: 503 });
  }

  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const preferredLocation = typeof body?.preferredLocation === "string" ? body.preferredLocation.trim().toLowerCase() : "";
  if (!email || !validEmail(email)) {
    return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400 });
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(preferredLocation) || preferredLocation.length > 80) {
    return NextResponse.json({ error: "Please choose a valid preferred restaurant." }, { status: 400 });
  }

  if (marketingEmailConfigured()) {
    const signup = await subscribeMarketingContact(email, preferredLocation);
    if (!signup.ok) return NextResponse.json({ error: "Signup could not be completed." }, { status: 502 });

  } else if (webhookUrl) {
    const response = await fetch(webhookUrl, {
      method: "POST",
      signal: AbortSignal.timeout(20_000),
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, preferredLocation, source: "website-popup" }),
    }).catch(() => null);
    if (!response?.ok) return NextResponse.json({ error: "Signup could not be completed." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
});
