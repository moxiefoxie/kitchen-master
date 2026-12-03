export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.kitchenmasterusa.com').replace(/\/$/, '');
export const SOCIAL_IMAGE = '/images/spread.jpg';
export const isPreviewDeployment = process.env.VERCEL_ENV === 'preview' || process.env.SITE_NOINDEX === '1';
export function pageMetadata(title: string, description: string, path: string, noIndex = false) {
  const url = `${SITE_URL}${path}`;
  return { title: { absolute: title }, description, alternates: { canonical: url },
    robots: noIndex || isPreviewDeployment ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { title, description, url, type: 'website' as const, siteName: 'Kitchen Master', images: [{ url: `${SITE_URL}${SOCIAL_IMAGE}`, alt: 'A spread of Kitchen Master dishes' }] },
    twitter: { card: 'summary_large_image' as const, title, description, images: [`${SITE_URL}${SOCIAL_IMAGE}`] },
  };
}
