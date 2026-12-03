'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { Sentry.captureException(error); }, [error]);
  return <main style={{padding:'100px 24px',minHeight:'70vh'}}><h1>We couldn’t load this page.</h1><p>Please try again in a moment.</p><button type="button" onClick={reset}>Try again</button><p><Link href="/">Choose your restaurant</Link></p></main>;
}
