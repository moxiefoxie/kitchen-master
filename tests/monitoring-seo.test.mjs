import test from 'node:test';
import assert from 'node:assert/strict';
import { scrubErrorEvent } from '../lib/monitoring.ts';
import { pageMetadata } from '../lib/seo.ts';
test('error reports omit form data, cookies, users and sensitive URL parameters',()=>{
 const event=scrubErrorEvent({user:{email:'private@example.com'},extra:{resume:'private'},breadcrumbs:[{message:'private'}],request:{url:'https://site.test/api?token=secret',data:{email:'private@example.com'},headers:{cookie:'secret'},method:'POST'},exception:{values:[{value:'private@example.com https://site.test/?token=secret',stacktrace:{frames:[{filename:'https://site.test/script.js?key=secret',vars:{secret:true}}]}}]}});
 assert.equal(event.user,undefined);assert.equal(event.extra,undefined);assert.deepEqual(event.breadcrumbs,[]);
 assert.deepEqual(event.request,{url:'https://site.test/api',method:'POST'});
 assert.equal(JSON.stringify(event).includes('secret'),false);
 assert.equal(JSON.stringify(event).includes('private@example.com'),false);
});
test('page metadata preserves location context, social images and explicit noindex',()=>{
 const meta=pageMetadata('Title','Description','/?location=frisco',true);
 assert.ok(meta.alternates.canonical.endsWith('/?location=frisco'));assert.equal(meta.robots.index,false);
 assert.equal(meta.openGraph.url,meta.alternates.canonical);assert.ok(meta.twitter.images[0].endsWith('/images/spread.jpg'));
});
