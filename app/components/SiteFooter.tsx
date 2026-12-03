"use client";

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

export default function SiteFooter() {
  const pathname = usePathname(), params = useSearchParams();
  const slug = params.get('location') || pathname.match(/^\/(?:careers|locations)\/([^/]+)/)?.[1];
  const location = slug && ['suwanee', 'frisco', 'southlake', 'midtown'].includes(slug) ? slug : undefined;
  return <footer className="site-privacy-footer" aria-label="Website information"><Link href="/">Kitchen Master</Link><Link href="/privacy">Privacy notice</Link><Link href={`/pages/contact${location ? `?location=${location}` : ''}`}>Contact us</Link></footer>;
}
