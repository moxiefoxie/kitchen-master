import ownerInformation from './ownerInformation.json';
import { validPreviewToken } from "@/lib/previewToken";
import { draftMode } from "next/headers";
import { contentAppliesToLocation } from "@/app/restaurantScope";
import { STRAPI_URL } from "@/lib/strapi";

export const DEFAULT_HIRING_ROLES = [
  "Front of house",
  "Server",
  "Bartender",
  "Host",
  "Kitchen",
  "Sushi chef",
  "Management",
  "Other",
] as const;

export type CareersLocation = {
  name: string;
  slug: string;
  state: string;
  orderUrl?: string;
  reservationUrl?: string;
  hiringEmail?: string;
  hiringRoles: string[];
  availableLocations: Array<{ name: string; slug: string; comingSoon: boolean }>;
  careerPage?: {
    heroEyebrow?: string;
    heroTitle?: string;
    heroAccent?: string;
    heroDescription?: string;
    formEyebrow?: string;
    formTitle?: string;
    formDescription?: string;
    submitLabel?: string;
    blurb?: { eyebrow?: string; heading?: string; body: string };
  };
};

type CmsLocation = {
  name?: unknown;
  slug?: unknown;
  state?: unknown;
  orderUrl?: unknown;
  reservationUrl?: unknown;
  hiringEmail?: unknown;
  hiringRoles?: unknown;
  locationStatus?: unknown;
};

type CmsCareerPage = {
  pageType?: unknown;
  slug?: unknown;
  location?: { slug?: string } | null;
  restaurantScope?: string;
  locations?: Array<{ slug: string }>;
  heroEyebrow?: unknown;
  heroTitle?: unknown;
  heroAccent?: unknown;
  heroDescription?: unknown;
  sections?: unknown;
  formConfig?: unknown;
};

function hiringRoles(value: unknown, slug: string): string[] {
  const fallback = Object.entries(ownerInformation).find(([key]) => key === slug)?.[1].hiringRoles ?? [...DEFAULT_HIRING_ROLES];
  if (!Array.isArray(value)) return [...fallback];

  const roles = value
    .map((role) => {
      if (typeof role === "string") return role.trim();
      if (role && typeof role === "object" && "name" in role && typeof role.name === "string") {
        return role.name.trim();
      }
      return "";
    })
    .filter((role, index, all) => role.length > 0 && all.indexOf(role) === index);

  return roles.length > 0 ? roles : [...fallback];
}

export async function getCareersLocation(slug: string, fresh = false, preview = false, token?: string): Promise<CareersLocation | null> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;

  preview = preview && ((await draftMode()).isEnabled || validPreviewToken(token, process.env.STRAPI_PREVIEW_SECRET));
  const previewQuery = preview && process.env.STRAPI_PREVIEW_SECRET ? `?preview=1&previewSecret=${encodeURIComponent(process.env.STRAPI_PREVIEW_SECRET)}` : "";
  const response = await fetch(`${STRAPI_URL}/api/kitchen-master-content${previewQuery}`, fresh || preview
    ? { cache: "no-store", signal: AbortSignal.timeout(8000) }
    : { next: { revalidate: 60 }, signal: AbortSignal.timeout(8000) });

  if (!response.ok) return null;

  const payload = await response.json() as { locations?: CmsLocation[]; pages?: CmsCareerPage[] };
  const location = payload.locations?.find((entry) => entry.slug === slug);
  if (!location || typeof location.name !== "string" || typeof location.state !== "string") return null;
  const configuredEmail = typeof location.hiringEmail === "string" ? location.hiringEmail.trim() : "";
  const careerPages = payload.pages?.filter((page) => page.pageType === "careers") ?? [];
  const slugs = (page: CmsCareerPage) => page.locations?.length ? page.locations.map((location) => location.slug) : page.location?.slug ? [page.location.slug] : [];
  const globalPage = careerPages.find((page) => !slugs(page).length && (!page.restaurantScope || page.restaurantScope === "all"));
  const locationPage = careerPages.find((page) => page !== globalPage && contentAppliesToLocation(page.restaurantScope, slugs(page), slug));
  const careerPage = locationPage ?? globalPage;
  const pageValue = (key: keyof CmsCareerPage) => {
    const value = careerPage?.[key] ?? globalPage?.[key];
    return typeof value === "string" && value.trim() ? value : undefined;
  };
  const formConfig = careerPage?.formConfig && typeof careerPage.formConfig === "object" && !Array.isArray(careerPage.formConfig)
    ? careerPage.formConfig as Record<string, unknown>
    : {};
  const formValue = (key: string) => typeof formConfig[key] === "string" && String(formConfig[key]).trim()
    ? String(formConfig[key])
    : undefined;
  const section = Array.isArray(careerPage?.sections)
    ? careerPage.sections.find((item) => item && typeof item === "object" && "body" in item && typeof item.body === "string" && item.body.trim()) as Record<string, unknown> | undefined
    : undefined;

  return {
    name: location.name,
    slug,
    state: location.state,
    orderUrl: typeof location.orderUrl === "string" ? location.orderUrl : undefined,
    reservationUrl: typeof location.reservationUrl === "string" ? location.reservationUrl : undefined,
    hiringEmail: /^\S+@\S+\.\S+$/.test(configuredEmail) ? configuredEmail : undefined,
    hiringRoles: hiringRoles(location.hiringRoles, slug),
    availableLocations: (payload.locations ?? []).flatMap((entry) => typeof entry.name === "string" && typeof entry.slug === "string"
      ? [{ name:entry.name, slug:entry.slug, comingSoon:entry.locationStatus === "coming-soon" }]
      : []),
    careerPage: careerPage ? {
      heroEyebrow: pageValue("heroEyebrow"),
      heroTitle: pageValue("heroTitle"),
      heroAccent: pageValue("heroAccent"),
      heroDescription: pageValue("heroDescription"),
      formEyebrow: formValue("formEyebrow"),
      formTitle: formValue("formTitle"),
      formDescription: formValue("formDescription"),
      submitLabel: formValue("submitLabel"),
      blurb: section && typeof section.body === "string" ? {
        eyebrow: typeof section.eyebrow === "string" ? section.eyebrow : undefined,
        heading: typeof section.heading === "string" ? section.heading : undefined,
        body: section.body,
      } : undefined,
    } : undefined,
  };
}
