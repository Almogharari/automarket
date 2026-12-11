import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const between = (start, end) => {
  const a = html.indexOf(start), b = html.indexOf(end, a);
  assert.ok(a >= 0 && b > a, `missing source section: ${start}`);
  return html.slice(a, b);
};

test('draft restore applies a validated supplied draft without requiring a storage round-trip', () => {
  const source = between('function applyListingDraft(draft)', 'function clearListingDraft');
  assert.match(source, /if\(!listingForm\|\|!draft\?\.values/);
  assert.doesNotMatch(source, /readListingDraft\(\)/);
  assert.match(source, /LISTING_DRAFT_FIELDS\.has\(name\)/);
  assert.match(source, /value\.length>2000/);
  assert.match(source, /return true/);
});

test('restoring a saved later wizard step bypasses forward-navigation validation only for restore', () => {
  assert.match(html, /function setPublishStep\(next,options=\{\}\)\{const steps=/);
  assert.match(html, /!options\.skipValidation&&next>publishStep/);
  assert.match(html, /\{skipValidation:true\}/);
});

test('failed draft restore reports a useful status and does not claim import success', () => {
  const source = between("draftFileInput?.addEventListener('change'", "restoreDraftButton?.addEventListener");
  assert.match(source, /if\(applyListingDraft\(draft\)\)setDraftStatus/);
  assert.match(html, /הטיוטה אינה מכילה פרטים שניתן לשחזר/);
});

test('draft export remains text-only and uploaded photos are explicitly excluded from drafts', () => {
  assert.match(html, /תמונות אינן נכללות/);
  assert.match(html, /תמונות צריך לבחור מחדש/);
  assert.match(html, /LISTING_DRAFT_FIELDS/);
});
