import * as Sentry from "@sentry/nextjs";
import { cache } from 'react';
import { STRAPI_URL } from './strapi';

/** Published content only. Draft preview continues through authenticated routes. */
export const getPublicContent = cache(async () => {
  try {
    const response = await fetch(`${STRAPI_URL}/api/kitchen-master-content`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`CMS returned ${response.status}`);
    return await response.json();
  } catch {
    Sentry.captureException(new Error('Published CMS unavailable'), { tags: { area: 'cms-fallback' } });
    console.error('Published CMS content unavailable; using the approved menu snapshot.');
    return null;
  }
});
