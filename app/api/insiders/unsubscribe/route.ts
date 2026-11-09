import { NextResponse } from 'next/server';
import { cmsMailRequest } from '@/lib/email';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  const url = new URL(request.url);
  const form = await request.formData().catch(() => null);
  const token = String(form?.get('token') || url.searchParams.get('token') || '');
  const response = await cmsMailRequest('unsubscribe', { token });
  // RFC 8058 clients POST to the same URL referenced by List-Unsubscribe.
  if (form?.get('List-Unsubscribe') === 'One-Click') return NextResponse.json({ ok: response?.ok ?? false }, { status: response?.ok ? 200 : 400 });
  const destination = new URL('/insiders/unsubscribe', request.url);
  if (response?.ok) destination.searchParams.set('done', '1');
  else { destination.searchParams.set('token', token); destination.searchParams.set('error', '1'); }
  return NextResponse.redirect(destination, 303);
}

export async function GET(request: Request) {
  const destination = new URL('/insiders/unsubscribe', request.url);
  destination.searchParams.set('token', new URL(request.url).searchParams.get('token') || '');
  return NextResponse.redirect(destination, 303);
}
