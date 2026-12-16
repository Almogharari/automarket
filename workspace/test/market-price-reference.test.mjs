import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

test('v4.9.54 exposes the Ministry of Transport public market-price reference transparently', () => {
  assert.equal((html.match(/id="governmentPriceListLink"/g) || []).length, 1, "the government price reference must appear exactly once");
  assert.equal((html.match(/id="governmentPriceList"/g) || []).length, 1, "the government price card must appear exactly once");
  assert.match(html, /href="https:\/\/carlistprice\.mot\.gov\.il\/"/);
  assert.match(html, /מחירון העם של משרד התחבורה/);
  assert.match(html, /המבוסס על דיווחי עסקאות/);
  assert.match(html, /לא הערכת שווי או התחייבות למחיר עסקה/);
  assert.match(html, /target="_blank" rel="noopener noreferrer"/);
});
