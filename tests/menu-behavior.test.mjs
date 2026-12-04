import assert from 'node:assert/strict';
import test from 'node:test';
import { contentAppliesToLocation } from '../app/restaurantScope.ts';
import { matchesAllergenFilter } from '../app/menuFilters.ts';

test('selected restaurants override legacy scope without leaking to other restaurants', () => {
  assert.equal(contentAppliesToLocation('all', ['frisco','southlake'], 'suwanee'), false);
  assert.equal(contentAppliesToLocation('frisco', ['frisco','southlake'], 'southlake'), true);
  assert.equal(contentAppliesToLocation('multiple', [], 'suwanee'), false);
  assert.equal(contentAppliesToLocation('all', [], 'suwanee'), true);
  assert.equal(contentAppliesToLocation('frisco', [], 'southlake'), false);
});
test('allergy exclusions combine using assigned tags without requiring review', () => {
  const item = { name: 'Test', price: '10', allergensReviewed: true, allergens: [{slug:'soy',name:'Soy'}] };
  assert.equal(matchesAllergenFilter(item, ['milk']), true);
  assert.equal(matchesAllergenFilter(item, ['milk','soy']), false);
  assert.equal(matchesAllergenFilter({...item,allergensReviewed:false}, ['milk']), true);
  assert.equal(matchesAllergenFilter({...item,allergens:undefined}, ['milk']), true);
  assert.equal(matchesAllergenFilter({...item,allergens:[]}, ['milk']), true);
  assert.equal(matchesAllergenFilter({...item,allergensReviewed:false}, []), true);
});

import { createPreviewToken, validPreviewToken } from '../lib/previewToken.ts';
test('embedded preview tickets expire and reject modified signatures', () => {
  const now=Date.now(), token=createPreviewToken('test-only',now);
  assert.equal(validPreviewToken(token,'test-only',now),true);
  assert.equal(validPreviewToken(token,'wrong-secret',now),false);
  assert.equal(validPreviewToken(token,'test-only',now+1800001),false);
  assert.equal(validPreviewToken(token+'x','test-only',now),false);
  assert.equal(validPreviewToken(undefined,'test-only',now),false);
});

import { serviceTimes } from '../app/reservationSchedule.ts';
test('preferred reservation times preserve Suwanee and respect Texas closing days', () => {
  const monday = new Date('2026-11-09T12:00:00');
  const sunday = new Date('2026-11-15T12:00:00');
  assert.deepEqual(serviceTimes(monday, 'Suwanee'), []);
  assert.deepEqual(serviceTimes(monday, 'Southlake'), []);
  assert.deepEqual(serviceTimes(sunday, 'Southlake'), ['5:00 PM', '6:30 PM', '8:00 PM']);
  assert.ok(serviceTimes(monday, 'Frisco').length);
  assert.ok(serviceTimes(sunday, 'Frisco').length);
  assert.deepEqual(serviceTimes(new Date('2026-11-13T12:00:00'), 'Suwanee'), ['5:00 PM', '6:30 PM', '8:00 PM', '9:00 PM']);
});
