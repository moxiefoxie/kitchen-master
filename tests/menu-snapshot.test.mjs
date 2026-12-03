import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { normalizeMenuCatalog } from '../lib/menuCatalog.ts';
const snapshot = JSON.parse(await readFile(new URL('../app/menuSnapshot.json',import.meta.url),'utf8'));
const all = [...snapshot.food,...snapshot.drink,...snapshot.happyHour];
test('fallback preserves approved per-location item counts and no shared legacy menus',()=>{
  for(const [slug,count] of Object.entries({suwanee:175,frisco:112,southlake:222})) {
    const categories=all.filter(c=>c.locationSlugs.includes(slug));
    assert.equal(categories.reduce((n,c)=>n+c.items.length,0),count);
    assert.ok(categories.every(c=>c.locationSlugs.length===1));
  }
  assert.equal(snapshot.happyHour.filter(c=>c.locationSlugs.includes('frisco')).length,0);
  assert.ok(!all.some(c=>c.items.some(i=>i.name==='Crispy Pork Chop')));
  assert.match(snapshot.happyHourCopy.southlake.description,/2:30.*6:00/);
});
test('CMS normalization preserves deliberate empty menus, location assignments, review flags and prices',()=>{
 const result=normalizeMenuCatalog([{name:'Live',menuType:'food',locations:[{slug:'frisco'}],items:[{name:'Test',price:'$3 off',allergensReviewed:true,allergens:[{slug:'eggs',name:'Eggs'}],image:{url:'/uploads/a.jpg'}}]}],'https://cms.test');
 assert.deepEqual(result.happyHour,[]);
 assert.deepEqual(result.food[0].locationSlugs,['frisco']);
 assert.equal(result.food[0].items[0].allergensReviewed,true);
 assert.equal(result.food[0].items[0].image.url,'https://cms.test/uploads/a.jpg');
 assert.equal(result.food[0].items[0].price,'$3 off');
 assert.deepEqual(normalizeMenuCatalog([]),{food:[],drink:[],happyHour:[]});
});
test('allergen starter tags include explicit egg in fried rice and retain owner verification state',()=>{
 const rice=snapshot.food.find(c=>c.name==='Noodles & Rice'&&c.locationSlugs.includes('suwanee')).items.find(i=>i.name==='KM Fried Rice');
 assert.ok(rice.allergens.some(a=>a.slug==='eggs'));
 assert.equal(rice.allergensReviewed,false);
});
