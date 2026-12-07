import * as Sentry from "@sentry/nextjs";
import { validPreviewToken } from "@/lib/previewToken";
import { draftMode } from "next/headers";
import { NextResponse } from "next/server";
import { STRAPI_URL as cmsUrl } from "@/lib/strapi";

async function request(path: string, preview = false) {
  if (!cmsUrl) return null;

  const response = await fetch(`${cmsUrl.replace(/\/$/, "")}${path}`, {
    headers: process.env.STRAPI_API_TOKEN
      ? { Authorization: `Bearer ${process.env.STRAPI_API_TOKEN}` }
      : undefined,
    signal: AbortSignal.timeout(8000),
    ...(preview ? { cache: "no-store" as const } : { next: { revalidate: 60 } }),
  });

  if (!response.ok) throw new Error(`Strapi returned ${response.status}`);
  return response.json();
}

function absoluteMedia<T>(media: T): T {
  if (!cmsUrl || !media) return media;
  if (Array.isArray(media)) return media.map(absoluteMedia) as T;
  if (typeof media === "object" && "url" in media && (
    "mime" in media ||
    "formats" in media ||
    "provider" in media
  )) {
    const item = media as Record<string, unknown>;
    if (typeof item.url === "string" && item.url.startsWith("/")) {
      return { ...item, url: `${cmsUrl.replace(/\/$/, "")}${item.url}` } as T;
    }
  }
  if (typeof media === "object") {
    return Object.fromEntries(Object.entries(media as Record<string, unknown>).map(([key, value]) => [key, absoluteMedia(value)])) as T;
  }
  return media;
}

export async function GET(incomingRequest: Request) {
  if (!cmsUrl) return NextResponse.json({ configured: false });

  try {
    const preview = new URL(incomingRequest.url).searchParams.get("preview") === "1";
    if (preview && !(await draftMode()).isEnabled && !validPreviewToken(new URL(incomingRequest.url).searchParams.get("previewToken"), process.env.STRAPI_PREVIEW_SECRET)) return NextResponse.json({ error: "Open Preview from Strapi to view drafts." }, { status: 401 });
    const previewQuery = preview && process.env.STRAPI_PREVIEW_SECRET
      ? `?preview=1&previewSecret=${encodeURIComponent(process.env.STRAPI_PREVIEW_SECRET)}`
      : "";
    const content = await request(`/api/kitchen-master-content${previewQuery}`, preview);

    if (preview && !content?.preview) throw new Error("CMS preview secret mismatch");
    const locations = (content?.locations ?? []).map((location: Record<string, unknown>) => ({
      ...location,
      heroImage: absoluteMedia(location.heroImage),
      heroVideo: absoluteMedia(location.heroVideo),
      gallery: absoluteMedia(location.gallery),
    }));
    const pages = (content?.pages ?? []).map((page: Record<string, unknown>) => absoluteMedia(page));

    return NextResponse.json({
      configured: true,
      locations,
      settings: content?.settings ?? null,
      menuCategories: absoluteMedia(content?.menuCategories ?? []),
      pages,
      homepageSections: absoluteMedia(content?.homepageSections ?? []),
      campaigns: absoluteMedia(content?.campaigns ?? []),
      happenings: absoluteMedia(content?.happenings ?? []),
      preview: content?.preview ?? false,
    }, { headers: { "Cache-Control": preview ? "private, no-store" : "public, max-age=60" } });
  } catch {
    console.error("CMS request failed");
    Sentry.captureException(new Error("CMS content endpoint failed"), { tags: { area: "cms" } });
    return NextResponse.json({ configured: true, unavailable: true }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
