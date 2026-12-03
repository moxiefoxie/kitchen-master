import { NextResponse } from 'next/server';
import { limitedBody, FormError } from '@/lib/formSubmission';
import { cmsMailRequest } from '@/lib/email';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  const url = new URL(request.url);
  let form: FormData | null;
  try { form = await (await limitedBody(request, 2048)).formData(); }
  catch (error) { return NextResponse.json({ error:'Invalid unsubscribe request.' }, { status:error instanceof FormError ? error.status : 400, headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'} }); }
  const token = String(form?.get('token') || url.searchParams.get('token') || '');
  if (token.length > 200 || !/^[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]{43}$/.test(token)) return NextResponse.json({error:'Invalid unsubscribe link.'},{status:400,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
  const response = await cmsMailRequest('unsubscribe', { token });
  // RFC 8058 clients POST to the same URL referenced by List-Unsubscribe.
  if (form?.get('List-Unsubscribe') === 'One-Click') return NextResponse.json({ ok: response?.ok ?? false }, { status: response?.ok ? 200 : 400, headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'} });
  const destination = new URL('/insiders/unsubscribe', request.url);
  if (response?.ok) destination.searchParams.set('done', '1');
  else { destination.searchParams.set('token', token); destination.searchParams.set('error', '1'); }
  return NextResponse.redirect(destination, { status:303,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'} });
}

export async function GET(request: Request) {
  const destination = new URL('/insiders/unsubscribe', request.url);
  const token = new URL(request.url).searchParams.get('token') || '';
  if(token.length>200)return new Response('Invalid unsubscribe link.',{status:400,headers:{'Cache-Control':'no-store'}});
  destination.searchParams.set('token', token);
  return NextResponse.redirect(destination, { status:303,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'} });
}
