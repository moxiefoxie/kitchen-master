import { createHmac, timingSafeEqual } from "node:crypto";

// A short-lived signed ticket keeps embedded previews working when Safari blocks
// third-party cookies. The shared CMS secret never reaches the rendered page.
export function createPreviewToken(secret: string, now = Date.now()) {
  const expires = String(now + 30 * 60 * 1000);
  return `${expires}.${createHmac("sha256", secret).update(expires).digest("hex")}`;
}

export function validPreviewToken(token: string | null | undefined, secret: string | undefined, now = Date.now()) {
  if (!token || !secret) return false;
  const [expires, signature, extra] = token.split(".");
  if (extra || !/^\d+$/.test(expires) || !/^[a-f0-9]{64}$/.test(signature ?? "")) return false;
  if (Number(expires) <= now || Number(expires) > now + 30 * 60 * 1000) return false;
  const expected = createHmac("sha256", secret).update(expires).digest("hex");
  return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}
