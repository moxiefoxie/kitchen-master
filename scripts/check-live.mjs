// Read-only acceptance checks. Safe to point at a deployment or the final domain.
import assert from 'node:assert/strict';
const base=new URL(process.argv[2]||'https://kitchen-master-two.vercel.app');
if(base.protocol!=='https:' && !['127.0.0.1','localhost'].includes(base.hostname))throw Error('Use HTTPS outside localhost.');
for(const path of ['/','/?location=frisco','/?location=southlake','/?location=suwanee','/locations/frisco','/locations/southlake','/locations/suwanee','/pages/contact','/careers/frisco','/privacy','/robots.txt','/sitemap.xml','/api/cms','/api/health']){
 const start=performance.now();const response=await fetch(new URL(path,base),{signal:AbortSignal.timeout(20000)});assert.equal(response.status,200,path);
 const text=await response.text();
 if(path==='/api/health')assert.equal(JSON.parse(text).ok,true);
 if(path==='/api/cms'){assert.ok(JSON.parse(text).menuCategories.length);assert.ok(Buffer.byteLength(Buffer.from(text).toString('base64'))<1_500_000,'CMS cache budget');}
 if(path==='/sitemap.xml')assert.match(text,/https:\/\/www\.kitchenmasterusa\.com/);
 if(path==='/locations/frisco'){assert.match(text,/application\/ld\+json/);assert.match(text,/rel="canonical" href="https:\/\/www\.kitchenmasterusa\.com\/locations\/frisco"/);}
 console.log(`${path}: ${response.status}, ${Math.round(performance.now()-start)} ms, ${Buffer.byteLength(text)} bytes`);
}
for(const path of ['/api/cms?preview=1','/api/preview?secret=invalid&path=/'])assert.equal((await fetch(new URL(path,base))).status,401,path);
assert.equal((await fetch(new URL('/page-that-does-not-exist',base))).status,404);
console.log('PASS: read-only public routes, SEO, CMS health/cache budget and preview protection.');
