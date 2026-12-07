// Real Next server + loopback-only CMS/mail sink. Never reads production credentials.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
const token = randomBytes(24).toString('hex');
const received = []; let contentReads = 0; let mailFails = false; let contentFails = false; let contentDelay = 0;
const locations = ['suwanee','frisco','southlake'].map(slug => ({ slug, name:slug[0].toUpperCase()+slug.slice(1),state:slug==='suwanee'?'Georgia':'Texas',address:'1 Test Road',city:'Test, TX 75000',contactEmail:`${slug}@example.test`,privateDiningEmail:`events-${slug}@example.test`,hiringEmail:`jobs-${slug}@example.test`,hiringRoles:['Server'],locationStatus:'open' }));
locations[1].heroImage={url:'/uploads/fallback.webp',mime:'image/webp'};
locations[1].heroVideo={url:'/uploads/hero.mp4',mime:'video/mp4'};
locations.push({...locations[1],slug:'midtown',name:'Midtown',locationStatus:'coming-soon'});
const payload = { locations, settings:{ contactEmail:'contact@example.test',franchiseEmail:'franchise@example.test' },menuCategories:[{name:'Smoke menu',slug:'smoke',menuType:'food',restaurantScope:'all',locations:[],items:[{name:'Smoke dumpling',price:'10',allergens:[],locations:[]}]}],pages:[{slug:'contact',title:'Contact',pageType:'contact'},{slug:'private-dining',title:'Private Dining',pageType:'private-dining'},{slug:'franchise',title:'Franchise',pageType:'franchise'}],homepageSections:[],happenings:[],campaigns:[],preview:false };
const cms = createServer(async (req,res) => {
 res.setHeader('content-type','application/json');
 if(req.url.startsWith('/api/kitchen-master-content')) { contentReads++; if(contentDelay)await new Promise(r=>setTimeout(r,contentDelay)); res.statusCode=contentFails?503:200; res.end(JSON.stringify(contentFails?{error:'test outage'}:payload)); return; }
 if(req.url.startsWith('/api/insiders/website/') && req.method==='POST') {
  assert.equal(req.headers['x-website-mail-token'],token);
  let text='';for await(const chunk of req)text+=chunk;
  const body=JSON.parse(text); if(req.url.endsWith('/authorize')){assert.match(body.key,/^[a-f0-9]{64}$/);res.end('{"ok":true}');return;} received.push({path:req.url,body});
  if(body.to)assert.match(body.to,/@example\.test$/);
  res.statusCode=mailFails?503:200;res.end(JSON.stringify({ok:!mailFails,created:true}));return;
 }
 res.statusCode=404;res.end('{}');
});
await new Promise(resolve=>cms.listen(0,'127.0.0.1',resolve));
const cmsUrl=`http://127.0.0.1:${cms.address().port}`;
const portProbe=createServer();await new Promise(resolve=>portProbe.listen(0,'127.0.0.1',resolve));const port=portProbe.address().port;await new Promise(resolve=>portProbe.close(resolve));
const base=`http://127.0.0.1:${port}`;
const env=Object.fromEntries(['PATH','HOME','TMPDIR','SystemRoot'].filter(key=>process.env[key]).map(key=>[key,process.env[key]]));
Object.assign(env,{NODE_ENV:'production',NEXT_TELEMETRY_DISABLED:'1',CMS_SMOKE_TEST:'1',STRAPI_URL:cmsUrl,STRAPI_MAIL_URL:cmsUrl,WEBSITE_MAIL_TOKEN:token,SITE_NOINDEX:'1',STRAPI_PREVIEW_SECRET:randomBytes(24).toString('hex'),STRAPI_API_TOKEN:'',SENTRY_DSN:'',NEXT_PUBLIC_SENTRY_DSN:'',INQUIRY_WEBHOOK_URL:'',HIRING_WEBHOOK_URL:'',INSIDERS_WEBHOOK_URL:''});
const child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{env,stdio:['ignore','pipe','pipe']});
let logs='';child.stdout.on('data',chunk=>logs+=chunk);child.stderr.on('data',chunk=>logs+=chunk);
const get=path=>fetch(base+path,{redirect:'manual',signal:AbortSignal.timeout(15000)});
let ip=1;
async function submit(path,values,json=false,extra={}) {
 const body=json?JSON.stringify(values):Object.entries(values).reduce((form,[key,value])=>{form.set(key,value);return form;},new FormData());
 return fetch(base+path,{method:'POST',body,headers:{accept:'application/json',origin:base,'x-forwarded-for':`192.0.2.${ip++}`,...(json?{'content-type':'application/json'}:{}),...extra},redirect:'manual',signal:AbortSignal.timeout(15000)});
}
try {
 for(let n=0;n<100;n++){try{if((await get('/privacy')).ok)break;}catch{}if(child.exitCode!==null)throw Error('Next exited');if(n===99)throw Error('Next did not start');await new Promise(r=>setTimeout(r,200));}
 for(const path of ['/?location=frisco','/privacy','/pages/contact?location=frisco','/careers/frisco','/locations/frisco','/robots.txt','/sitemap.xml','/api/health'])assert.equal((await get(path)).status,200,path);
 const missing=await get('/this-page-does-not-exist');assert.equal(missing.status,404);assert.match(await missing.text(),/to the table/);
 assert.equal((await get('/api/cms?preview=1')).status,401);
 assert.equal((await get('/api/preview?secret=wrong&path=/')).status,401);
 assert.equal((await submit('/api/insiders/unsubscribe',{token:'invalid'})).status,400);
 assert.equal((await submit('/api/insiders/unsubscribe',{token:'x'.repeat(3000)})).status,413);
 const first=await get('/api/cms');assert.equal(first.status,200);assert.match(first.headers.get('cache-control'),/max-age=60/);const readCount=contentReads;
 const content=await first.json();
 for(const slug of ['frisco','midtown']){
  const location=content.locations.find(row=>row.slug===slug);
  assert.equal(location.heroVideo.url,`${cmsUrl}/uploads/hero.mp4`);
  assert.equal(location.heroImage.url,`${cmsUrl}/uploads/fallback.webp`);
  const html=await (await get(`/locations/${slug}`)).text();
  assert.ok(html.includes('/uploads/hero.mp4'),`${slug} must receive the video`);
  assert.ok(html.includes('/uploads/fallback.webp'),`${slug} must retain the image`);
 }
 for(let n=0;n<3;n++)assert.equal((await get('/api/cms')).status,200);
 assert.equal(contentReads,readCount,'published requests must reuse Next Data Cache');
 const values={name:'Smoke Test',email:'guest@example.test',phone:'5550101234',message:'Synthetic CI test',location:'frisco'};
 for(const type of ['contact','private-dining','franchise']){
  const response=await submit('/api/inquiry',{...values,inquiryType:type,subject:'Question',eventDate:'2099-01-02',partySize:'12',eventType:'Dinner',targetMarket:'Test',experience:'Hospitality',investmentRange:'Undecided'});assert.equal(response.status,200,`${type}: ${await response.text()}`);assert.equal(response.headers.get('cache-control'),'no-store');
 }
 const resume=new File(['%PDF-1.7\nSynthetic test resume\n%%EOF'],'resume.pdf',{type:'application/pdf'});
 assert.equal((await submit('/api/apply',{...values,role:'Server',resume})).status,200);
 assert.equal((await submit('/api/insiders',{email:'guest@example.test',preferredLocation:'frisco'},true)).status,200);
 assert.equal(received.length,5);assert.equal(received[0].body.to,'frisco@example.test');assert.equal(received[1].body.to,'events-frisco@example.test');assert.equal(received[2].body.to,'franchise@example.test');assert.equal(received[3].body.to,'jobs-frisco@example.test');assert.match(received[3].body.attachments[0].content,/^JVBER/);
 assert.equal((await submit('/api/inquiry',{...values,inquiryType:'contact',subject:'Question'})).status,200);assert.equal(received[0].body.idempotencyKey,received[5].body.idempotencyKey);
 const sent=received.length;
 assert.equal((await submit('/api/inquiry',{companyWebsite:'spam'})).status,200);assert.equal(received.length,sent);
 assert.equal((await submit('/api/inquiry',{...values,inquiryType:'contact',subject:'Question' },false,{origin:'https://attacker.example'})).status,403);
 assert.equal((await submit('/api/inquiry',{...values,inquiryType:'contact',subject:'Question',email:'bad'})).status,400);
 assert.equal((await submit('/api/apply',{...values,role:'Server',resume:new File(['not pdf'],'resume.pdf')})).status,400);
 assert.equal((await submit('/api/insiders',{email:'invalid'},true)).status,400);
 assert.equal((await submit('/api/inquiry',{...values,message:'x'.repeat(40000)})).status,413);
 for(let n=0;n<10;n++)assert.equal((await submit('/api/insiders',{companyWebsite:'bot'},true,{'x-forwarded-for':'198.51.100.1'})).status,200);
 assert.equal((await submit('/api/insiders',{companyWebsite:'bot'},true,{'x-forwarded-for':'198.51.100.1'})).status,429);
 mailFails=true;assert.equal((await submit('/api/inquiry',{...values,inquiryType:'contact',subject:'Question'})).status,502);mailFails=false;
 contentFails=true;assert.equal((await get('/api/health')).status,503);assert.equal((await submit('/api/inquiry',{...values,inquiryType:'contact',subject:'Question'})).status,503);contentFails=false;
 contentDelay=9000;const slowStart=performance.now();assert.equal((await submit('/api/inquiry',{...values,inquiryType:'contact',subject:'Question'})).status,503);assert.ok(performance.now()-slowStart<11000,'CMS timeouts must bound slow requests');contentDelay=0;
 // Exercise real 60-second revalidation, including stale-while-revalidate.
 payload.settings.heroTitle='Fresh publish';console.log('Routes/forms/security passed. Checking 60-second cache expiry…');
 await new Promise(resolve=>setTimeout(resolve,61000));
 let refreshed=false;
 for(let n=0;n<30;n++){const data=await (await get('/api/cms')).json();if(data.settings?.heroTitle==='Fresh publish'){refreshed=true;break;}await new Promise(resolve=>setTimeout(resolve,200));}
 assert.ok(refreshed,'published content must refresh after cache TTL');assert.ok(contentReads>readCount);
 assert.doesNotMatch(logs,/Failed to set Next\.js data cache|items over 2MB|cache entry.*limit/i);
 console.log('PASS: route/SEO smoke, branded 404, five form flows, recipient routing, validation, origin/rate limits, delivery/outage failure, cache reuse and freshness. All email stayed in the local sink.');
} catch(error){console.error(logs.replaceAll(token,'[redacted]').slice(-6000));throw error;}
finally {child.kill('SIGTERM');await Promise.race([once(child,'exit'),new Promise(r=>setTimeout(r,5000))]);if(child.exitCode===null)child.kill('SIGKILL');cms.closeAllConnections();await new Promise(r=>cms.close(r));}
