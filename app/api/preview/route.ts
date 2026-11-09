import { createPreviewToken } from "@/lib/previewToken";
import { timingSafeEqual } from "node:crypto";
import { draftMode } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const expected = process.env.STRAPI_PREVIEW_SECRET;
  const supplied = url.searchParams.get("secret") ?? "";
  if (!expected || Buffer.byteLength(expected) !== Buffer.byteLength(supplied)
    || !timingSafeEqual(Buffer.from(expected), Buffer.from(supplied))) {
    return new Response("Invalid preview link. Check the preview secrets in Strapi and the website.", { status: 401 });
  }
  const path = url.searchParams.get("path") || "/";
  const destination = new URL(path, url.origin);
  if (!path.startsWith("/") || destination.origin !== url.origin) return new Response("Invalid preview destination", { status: 400 });
  const mode = await draftMode();
  if (url.searchParams.get("status") === "published") mode.disable();
  else { mode.enable(); destination.searchParams.set("preview", "1"); destination.searchParams.set("previewToken", createPreviewToken(expected)); }
  return NextResponse.redirect(destination, { headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
}
