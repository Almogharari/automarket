import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('search navigation preserves each history entry scroll position and restores it after results reload', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(html, /history\.replaceState\(\{\.\.\.currentState,scrollY:window\.scrollY\}/);
  assert.match(html, /history\.pushState\(\{automarketSearch:true,scrollY:window\.scrollY\}/);
  assert.match(html, /const targetScrollY=Number\.isFinite\(event\.state\?\.scrollY\)\?event\.state\.scrollY:0/);
  assert.match(html, /load\('replace'\)\.finally\(\(\)=>\{requestAnimationFrame\(\(\)=>window\.scrollTo\(0,targetScrollY\)\);\}\)/);
});
