import redirects from './lib/legacyRedirects.json';
import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs/config';
const nextConfig: NextConfig = { images: { remotePatterns: [{ protocol: "https", hostname: "devoted-angel-d525a2a640.media.strapiapp.com", pathname: "/**", search: "" }], formats: ["image/webp"], minimumCacheTTL: 86400 }, async redirects() { return redirects; } };
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG, project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: true,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN, deleteSourcemapsAfterUpload: true },
});
