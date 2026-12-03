import { createHash } from "node:crypto";

export type EmailAttachment = {
  filename: string;
  content: string;
};

type EmailTag = {
  name: string;
  value: string;
};

export type TransactionalEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
  tags?: EmailTag[];
  idempotencyKey?: string;
};

type EmailResult = {
  ok: boolean;
  status: number;
};

type MarketingSignupResult = EmailResult & {
  created: boolean;
};

function cmsUrl() {
  return (process.env.STRAPI_MAIL_URL || process.env.STRAPI_URL || '').trim().replace(/\/$/, '');
}

export function transactionalEmailConfigured() {
  return Boolean(cmsUrl() && process.env.WEBSITE_MAIL_TOKEN?.trim());
}

export const marketingEmailConfigured = transactionalEmailConfigured;

export async function cmsMailRequest(path: string, body: unknown, timeout = 20_000) {
  if (!transactionalEmailConfigured()) return null;
  return fetch(`${cmsUrl()}/api/insiders/website/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-website-mail-token': process.env.WEBSITE_MAIL_TOKEN!.trim() },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
    cache: 'no-store',
  }).catch(() => null);
}

export function submissionIdempotencyKey(kind: string, values: Record<string, string>) {
  const digest = createHash("sha256")
    .update(JSON.stringify(Object.entries(values).sort(([left], [right]) => left.localeCompare(right))))
    .digest("hex")
    .slice(0, 32);
  return `website-${kind}/${digest}`;
}

export function attachmentDigest(content: string) {
  return createHash("sha256").update(content).digest("hex").slice(0, 24);
}

export async function sendTransactionalEmail(message: TransactionalEmail): Promise<EmailResult> {
  const response = await cmsMailRequest('email', message);
  if (!response?.ok) console.error(`[email] Strapi mail request failed (${response?.status ?? 'network-error'}).`);
  return { ok: response?.ok ?? false, status: response?.status ?? 502 };
}

export async function subscribeMarketingContact(email: string, preferredLocation: string): Promise<MarketingSignupResult> {
  const response = await cmsMailRequest('subscribe', { email: email.trim().toLowerCase(), preferredLocation });
  const result = await response?.json().catch(() => null);
  return { ok: response?.ok ?? false, status: response?.status ?? 502, created: result?.created === true };
}
