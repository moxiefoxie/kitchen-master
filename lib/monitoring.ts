import type { ErrorEvent } from '@sentry/nextjs';

export function scrubErrorEvent(event: ErrorEvent): ErrorEvent {
  const scrub = (text: string) => text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]').replace(/(https?:\/\/[^\s?#]+)[?#][^\s]*/g, '$1');
  delete event.user;
  delete event.extra;
  event.breadcrumbs = [];
  if (event.request) {
    const { url, method } = event.request;
    event.request = { url: url ? scrub(url) : undefined, method };
  }
  if (event.message) event.message = scrub(event.message);
  for (const exception of event.exception?.values ?? []) {
    if (exception.value) exception.value = scrub(exception.value);
    for (const frame of exception.stacktrace?.frames ?? []) {
      if (frame.filename) frame.filename = scrub(frame.filename);
      delete frame.vars;
    }
  }
  return event;
}
