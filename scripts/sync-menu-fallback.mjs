// Explicit refresh, never run during a build: review and commit published changes.
import { readFile, writeFile } from 'node:fs/promises';
import { normalizeMenuCatalog } from '../lib/menuCatalog.ts';
const url = process.env.STRAPI_URL || 'https://devoted-angel-d525a2a640.strapiapp.com';
const data = process.argv[2] ? JSON.parse(await readFile(process.argv[2], 'utf8')) : await fetch(`${url}/api/kitchen-master-content`).then(r => { if (!r.ok) throw new Error(`CMS ${r.status}`); return r.json(); });
if (!Array.isArray(data.menuCategories) || !data.menuCategories.length) throw new Error('Refusing an invalid/empty CMS snapshot');
const active = data.locations.filter(l => l.locationStatus !== 'coming-soon').map(l => l.slug);
const categories = data.menuCategories.filter(c => c.locations?.some(l => active.includes(l.slug)));
const catalog = normalizeMenuCatalog(categories, url);
const happyHourCopy = Object.fromEntries(active.map(slug => {
 const sections=data.homepageSections.filter(s => s.sectionKey === 'happy-hour' && (s.locations?.some(l=>l.slug===slug) || s.restaurantScope===slug));
 const s=sections.at(-1); return [slug, { description:s?.body || '', disclaimer:s?.caption || '' }];
}));
await writeFile('app/menuSnapshot.json', JSON.stringify({ syncedAt:new Date().toISOString(), source:url, ...catalog, happyHourCopy }, null, 2)+'\n');
console.log('Saved CMS fallback:',Object.fromEntries(active.map(slug=>[slug,Object.values(catalog).flat().filter(c=>c.locationSlugs.includes(slug)).reduce((n,c)=>n+c.items.length,0)])));
