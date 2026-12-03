"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

export default function SubmissionForm({ children, action, className, successMessage = 'Thank you. Your message has been received by our team.' }: { children: ReactNode; action: string; className: string; successMessage?: string }) {
  const [state, setState] = useState<'idle'|'sending'|'error'|'success'>('idle');
  const [error, setError] = useState('');
  const busy = useRef(false), status = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => { if (state === 'error' || state === 'success') status.current?.focus(); }, [state]);
  return <form className={className} action={action} method="post" encType="multipart/form-data" aria-busy={state === 'sending'} onSubmit={async event => {
    event.preventDefault(); if (busy.current || state === 'success') return;
    const form = event.currentTarget, data = new FormData(form);
    const resume = data.get('resume');
    if (resume instanceof File && resume.size > 3 * 1024 * 1024) { setError('Your resume is too large. Please choose a file that is 3 MB or smaller.'); setState('error'); status.current?.focus(); return; }
    busy.current = true; setState('sending'); setError('');
    form.querySelectorAll('[aria-invalid]').forEach(el => { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); });
    try {
      const response = await fetch(action, { method: 'POST', body: data, headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(35_000) });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.ok) {
        if (typeof result?.field === 'string') { const control = form.elements.namedItem(result.field); if (control instanceof HTMLElement) { control.setAttribute('aria-invalid', 'true'); control.setAttribute('aria-describedby', id); } }
        setError(result?.error || 'We couldn’t submit your form. Please try again or contact the restaurant.'); setState('error');
      } else { setState('success'); form.reset(); }
    } catch { setError('We couldn’t confirm your submission. Your entries are still here. Please retry; if you receive a confirmation, no further submission is needed.'); setState('error'); }
    finally { busy.current = false; }
  }}>
    <div ref={status} id={id} className={`form-feedback form-wide${state === 'idle' ? ' empty' : ''}`} tabIndex={-1} role={state === 'error' ? 'alert' : 'status'}>
      {state === 'sending' ? 'Sending… Please keep this page open.' : state === 'error' ? error : state === 'success' ? successMessage : null}
    </div>
    {state !== 'success' && <>
      <p className="form-note form-wide">All fields are required unless marked optional.</p>
      <fieldset className="submission-fields" disabled={state === 'sending'}>{children}
        <label className="form-trap" aria-hidden="true">Leave this field empty<input name="companyWebsite" tabIndex={-1} autoComplete="off" /></label>
      </fieldset>
      <p className="form-note form-wide">We use your details to respond to this {action === '/api/apply' ? 'application' : 'inquiry'}. Please do not include sensitive identification or payment details. <a href="/privacy">Privacy notice</a>.</p>
    </>}
  </form>;
}
