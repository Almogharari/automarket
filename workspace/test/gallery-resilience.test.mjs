import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
test('v4.7 listing gallery gracefully handles unavailable images', () => {
  assert.match(html, /function markGalleryImageUnavailable\(img\)/);
  assert.match(html, /holder\.classList\.add\('image-unavailable'\)/);
  assert.match(html, /detail-gallery-stage\.image-unavailable::after/);
  assert.match(html, /photo-viewer-image-wrap\.image-unavailable::after/);
  assert.match(html, /detail-thumb\.image-unavailable::after/);
  assert.match(html, /hero\.hidden=false/);
  assert.match(html, /viewerImage\.hidden=false/);
});
test('v4.7 image gallery retains navigation and count after image failure', () => {
  assert.match(html, /function stepDetailImage\(delta\)/);
  assert.match(html, /detailGalleryCount/);
  assert.match(html, /photoViewerCount/);
  assert.match(html, /aria-label="התמונה הבאה"/);
  assert.match(html, /aria-label="התמונה הקודמת"/);
});
