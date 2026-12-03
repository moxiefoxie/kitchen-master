import test from 'node:test';
import assert from 'node:assert/strict';
import { field, guardRequest, limitedBody, validateResume, validateEvent, withFormErrors, formSuccess, MAX_RESUME_SIZE } from '../lib/formSubmission.ts';
import { restaurantToday, reservationDates, availablePreferredTimes } from '../app/reservationSchedule.ts';

test('restaurant calendar dates differ correctly across US timezone boundaries', () => {
 const now = new Date('2026-12-04T05:30:00Z');
 assert.equal(restaurantToday('Suwanee', now), '2026-12-04');
 assert.equal(restaurantToday('Southlake', now), '2026-12-03');
 assert.equal(reservationDates('Frisco', now)[0], '2026-12-03');
});
test('calendar date sequence survives DST and filters past times in restaurant time', () => {
 for (const now of ['2026-03-08T06:00:00Z', '2026-11-01T05:00:00Z']) {
  const dates = reservationDates('Suwanee', new Date(now));
  assert.equal(dates.length, 7); assert.equal(new Set(dates).size, 7);
 }
 assert.deepEqual(availablePreferredTimes('2026-12-03','Frisco',new Date('2026-12-04T00:30:00Z')), ['8:00 PM']);
 assert.deepEqual(availablePreferredTimes('2026-12-03','Suwanee',new Date('2026-12-04T01:01:00Z')), []);
 assert.deepEqual(availablePreferredTimes('2026-12-02','Frisco',new Date('2026-12-03T12:00:00Z')), []);
 assert.deepEqual(availablePreferredTimes('2026-12-07','Southlake',new Date('2026-12-03T12:00:00Z')), []);
});
test('forms reject duplicate values, oversized text, invalid calendar dates and fractional parties', () => {
 const form = new FormData(); form.set('name','abc'); assert.equal(field(form,'name'), 'abc');
 assert.throws(() => field(form,'name',2)); form.append('name','def'); assert.throws(() => field(form,'name'));
 for (const [date, count] of [['2026-02-30','2'], ['2026-12-01','2'], ['2026-12-04','2.5'],['2026-12-04','501']]) assert.throws(() => validateEvent(date,count,'2026-12-03'));
 assert.doesNotThrow(() => validateEvent('2026-12-03','500','2026-12-03'));
});
test('resume checks reject renamed content, short DOCX and oversized PDFs', async () => {
 await assert.rejects(validateResume(new File(['not a PDF'], 'resume.pdf')));
 await assert.rejects(validateResume(new File(['x'], 'resume.docx')));
 await assert.rejects(validateResume(new File([new Uint8Array(MAX_RESUME_SIZE+1)], 'resume.pdf')));
 await assert.rejects(validateResume(new File(['%PDF-1.7\n'], '../resume.pdf')));
 assert.ok(await validateResume(new File(['%PDF-1.7\n'], 'resume.pdf')));
});
test('body limits reject chunked overflow and cross-origin posts before delivery', async () => {
 await assert.rejects(limitedBody(new Request('https://site.test/api', {method:'POST', body:'abcdef'}),5));
 assert.throws(() => guardRequest(new Request('https://site.test/api',{headers:{origin:'https://evil.test'}})));
 assert.doesNotThrow(() => guardRequest(new Request('https://site.test/api',{headers:{origin:'https://site.test'}})));
});
test('server errors are readable without JS, JSON for enhanced forms, and redirects stay usable', async () => {
 const fail = withFormErrors(async () => { throw new Error('private database detail'); });
 const html = await fail(new Request('https://site.test/api',{headers:{accept:'text/html'}}));
 assert.equal(html.status,503); assert.match(html.headers.get('content-type'),/text\/html/); assert.ok(!(await html.text()).includes('private database detail'));
 const json = await fail(new Request('https://site.test/api',{headers:{accept:'application/json'}})); assert.equal(json.status,503); assert.match((await json.json()).error,/try again/);
 const ok = withFormErrors(async req => formSuccess(req,'/pages/contact?submitted=1'));
 const redirect = await ok(new Request('https://site.test/api')); assert.equal(redirect.status,303); assert.equal(redirect.headers.get('location'),'https://site.test/pages/contact?submitted=1');
 assert.deepEqual(await (await ok(new Request('https://site.test/api',{headers:{accept:'application/json'}}))).json(),{ok:true});
});
test('same-origin validation uses the public Host when Next internal URLs differ', () => {
 assert.doesNotThrow(() => guardRequest(new Request('http://localhost:3010/api', {headers:{host:'127.0.0.1:3010',origin:'http://127.0.0.1:3010'}})));
 assert.throws(() => guardRequest(new Request('http://localhost:3010/api', {headers:{host:'127.0.0.1:3010',origin:'https://evil.test'}})));
});
test('per-instance abuse protection stops repeated attempts without storing raw addresses', () => {
 const req = new Request('https://site.test/api', {headers:{'x-forwarded-for':'192.0.2.99','x-vercel-forwarded-for':'192.0.2.99'}});
 for(let i=0;i<10;i++) guardRequest(req);
 assert.throws(() => guardRequest(req), error => error.status === 429);
});
