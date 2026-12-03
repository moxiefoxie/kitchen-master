import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';
import { getPublicContent } from '@/lib/publicContent';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [{ url: `${SITE_URL}/privacy`, changeFrequency: 'monthly', priority: .3 }, { url: SITE_URL, changeFrequency: 'weekly', priority: 1 }];
  const content = await getPublicContent();
  for (const location of content?.locations ?? []) {
    entries.push({ url: `${SITE_URL}/locations/${location.slug}`, changeFrequency: 'weekly', priority: .9 });
    entries.push({ url: `${SITE_URL}/?location=${location.slug}`, changeFrequency: 'weekly', priority: .9 });
    if (location.locationStatus !== 'coming-soon') entries.push({ url: `${SITE_URL}/careers/${location.slug}`, changeFrequency: 'monthly', priority: .5 });
  }
  for (const page of content?.pages ?? []) {
    if (['home','our-story'].includes(page.slug) || page.noIndex) continue;
    entries.push({ url: `${SITE_URL}/pages/${page.slug}`, changeFrequency: 'monthly', priority: .6 });
  }
  return entries;
}
