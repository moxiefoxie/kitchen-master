import * as Sentry from '@sentry/nextjs';
import { scrubErrorEvent } from './lib/monitoring';
const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;
Sentry.init({ dsn, enabled: Boolean(dsn), environment: process.env.VERCEL_ENV || process.env.NODE_ENV,
  dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false, databaseQueryData: false, genAI: { inputs: false, outputs: false } }, tracesSampleRate: 0, maxBreadcrumbs: 0, beforeSend: scrubErrorEvent });
