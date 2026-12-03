import { isIP } from 'node:net';
import { cmsMailRequest, transactionalEmailConfigured } from './email.ts';
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';

export const MAX_RESUME_SIZE = 3 * 1024 * 1024;
const requests = new Map<string, { count: number; until: number }>();
const salt = randomBytes(24).toString('hex');
export class FormError extends Error {
  status: number;
  field?: string;
  constructor(message: string, status = 400, field?: string) { super(message); this.status = status; this.field = field; }
}

// Cheap per-instance backstop before the shared CMS database counter.
export function guardRequest(request: Request) {
  const origin = request.headers.get('origin');
  const expected = new URL(request.url);
  const host = request.headers.get('host');
  if (host) expected.host = host;
  if (request.headers.get('sec-fetch-site') === 'cross-site' || (origin && origin !== expected.origin)) {
    throw new FormError('Please submit this form from the Kitchen Master website.', 403);
  }
  const address = process.env.VERCEL ? request.headers.get('x-vercel-forwarded-for') : request.headers.get('x-forwarded-for');
  if (!address) return;
  const now = Date.now();
  for (const [key, value] of requests) if (value.until <= now) requests.delete(key);
  const key = createHash('sha256').update(`${salt}:${address}`).digest('hex');
  const entry = requests.get(key) ?? { count: 0, until: now + 600_000 };
  if (entry.count >= 10) throw new FormError('Too many attempts. Please wait ten minutes before trying again.', 429);
  if (requests.size >= 10_000 && !requests.has(key)) throw new FormError('Please try again in a few minutes.', 429);
  entry.count++; requests.set(key, entry);
}

async function guardSharedRate(request: Request) {
  if (!transactionalEmailConfigured()) return;
  const address = process.env.VERCEL ? request.headers.get('x-vercel-forwarded-for') : request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (!address || !isIP(address)) {
    if (process.env.VERCEL) throw new FormError('Please try again in a few minutes.', 503);
    return; // Local development without a reverse proxy.
  }
  const window = Math.floor(Date.now() / 600_000);
  const key = createHmac('sha256', process.env.WEBSITE_MAIL_TOKEN!.trim()).update(`${window}:${address}`).digest('hex');
  const response = await cmsMailRequest('authorize', { key }, 5000);
  if (response?.status === 429) throw new FormError('Too many attempts. Please wait ten minutes before trying again.', 429);
  if (!response?.ok) throw new FormError('We couldn’t process your submission. Please try again in a few minutes.', 503);
}

export async function limitedBody(request: Request, limit: number) {
  const length = Number(request.headers.get('content-length'));
  if (length > limit) throw new FormError('This submission is too large. Resumes must be 3 MB or smaller.', 413);
  const reader = request.body?.getReader();
  if (!reader) throw new FormError('Please complete the form before submitting.');
  const chunks: Uint8Array[] = []; let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      size += value.length;
      if (size > limit) { await reader.cancel(); throw new FormError('This submission is too large. Resumes must be 3 MB or smaller.', 413); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return new Response(Buffer.concat(chunks), { headers: { 'content-type': request.headers.get('content-type') || '' } });
}
export function field(form: FormData, name: string, limit = 200) {
  const values = form.getAll(name);
  if (values.length > 1 || values.some(value => typeof value !== 'string')) throw new FormError('Please check the form and try again.', 400, name);
  const value = typeof values[0] === 'string' ? values[0].trim() : '';
  if (value.length > limit) throw new FormError(`Please shorten this field to ${limit} characters or fewer.`, 400, name);
  return value;
}
export function validEmail(value: string) { return value.length <= 320 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value); }
export function validateEvent(date: string, guests: string, today: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date || date < today) {
    throw new FormError('Choose today or a future date for your event.', 400, 'eventDate');
  }
  if (!/^\d+$/.test(guests) || Number(guests) < 1 || Number(guests) > 500) throw new FormError('Enter a whole number of guests from 1 to 500.', 400, 'partySize');
}
export async function validateResume(file: File) {
  if (!file.size) throw new FormError('Please attach a resume.', 400, 'resume');
  if (file.size > MAX_RESUME_SIZE) throw new FormError('Resume must be 3 MB or smaller.', 400, 'resume');
  if (file.name.length > 200 || /[\x00-\x1f/\\]/.test(file.name)) throw new FormError('Please use a shorter, plain filename for your resume.', 400, 'resume');
  const data = Buffer.from(await file.arrayBuffer());
  const name = file.name.toLowerCase();
  // Format checks, not a malware scan. Do not inflate untrusted ZIP contents.
  const pdf = name.endsWith('.pdf') && data.subarray(0, 5).toString() === '%PDF-';
  const doc = name.endsWith('.doc') && data.subarray(0, 8).equals(Buffer.from('d0cf11e0a1b11ae1', 'hex')) && data.includes(Buffer.from('WordDocument', 'utf16le'));
  let docx = false;
  if (name.endsWith('.docx') && data.length >= 4 && data.readUInt16LE(0) === 0x4b50) {
    const files = new Set<string>();
    for (let i = 0; i + 46 <= data.length; i++) {
      if (data.readUInt32LE(i) !== 0x02014b50) continue;
      const length = data.readUInt16LE(i + 28);
      if (i + 46 + length > data.length) break;
      files.add(data.subarray(i + 46, i + 46 + length).toString());
      i += 45 + length + data.readUInt16LE(i + 30) + data.readUInt16LE(i + 32);
    }
    docx = files.has('[Content_Types].xml') && files.has('word/document.xml') && ![...files].some(f => /vbaProject\.bin$/i.test(f));
  }
  if (!pdf && !doc && !docx) throw new FormError('Upload a valid PDF, DOC, or DOCX resume. Renaming a file does not change its format.', 400, 'resume');
  return data;
}
export function formSuccess(request: Request, path: string) {
  return request.headers.get('accept')?.includes('application/json') ? Response.json({ ok: true }) : Response.redirect(new URL(path, request.url), 303);
}
function escape(value: string) { return value.replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]!); }
export function withFormErrors(handler: (request: Request) => Promise<Response>) {
  return async (request: Request) => {
    const requestId = randomUUID();
    let response: Response;
    try { guardRequest(request); await guardSharedRate(request); response = await handler(request); }
    catch (error) {
      const known = error instanceof FormError;
      response = Response.json({ error: known ? error.message : 'We couldn’t process your submission. Please try again or contact the restaurant.', field: known ? error.field : undefined }, { status: known ? error.status : 503 });
    }
    if (response.status >= 500) console.error(JSON.stringify({ event:'form_failure', route:new URL(request.url).pathname, status:response.status, requestId }));
    response = new Response(response.body, { status: response.status, headers: response.headers });
    response.headers.set('X-Request-Id',requestId);
    if (!response.ok && request.headers.get('accept')?.includes('text/html')) {
      const message = await response.clone().json().catch(() => ({}));
      return new Response(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Submission needs attention | Kitchen Master</title><body style="font:18px/1.6 system-ui;max-width:42rem;margin:10vh auto;padding:24px"><main><h1>We couldn’t submit your form.</h1><p>${escape(message.error || 'Please try again later.')}</p><p>Use your browser’s Back button to return to your form, or <a href="/pages/contact">contact the restaurant</a>.</p><a href="/privacy">Privacy notice</a></main></body></html>`, { status: response.status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'X-Request-Id':requestId, ...(response.status === 429 ? { 'Retry-After':'600' } : {}) } });
    }
    response = new Response(response.body, { status: response.status, headers: response.headers });
    response.headers.set('Cache-Control', 'no-store');
    if (response.status === 429) response.headers.set('Retry-After', '600');
    return response;
  };
}
