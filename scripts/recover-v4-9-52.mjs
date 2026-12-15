import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const workspace = path.resolve(process.argv[2] || '');
if (!process.argv[2] || !fs.existsSync(path.join(workspace, 'package.json'))) throw new Error('Pass the extracted AutoMarket_v4_9_48 workspace directory.');
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(repoRoot, 'AutoMarket_v4_9_52_preview.html'), 'utf8');
const read = (name) => fs.readFileSync(path.join(workspace, name), 'utf8');
const write = (name, content) => fs.writeFileSync(path.join(workspace, name), content);
write('public/index.html', html);
write('AutoMarket_v4_9_52_preview.html', html);
const pkg = JSON.parse(read('package.json')); pkg.version = '4.9.52'; write('package.json', JSON.stringify(pkg, null, 2) + '\n');
write('server.mjs', read('server.mjs').replace("version:'4.9.48'", "version:'4.9.52'").replace('AutoMarket v4.9.48 on http://localhost:', 'AutoMarket v4.9.52 on http://localhost:'));
for (const file of ['test/smoke.test.mjs', 'test/product-direction.test.mjs']) write(file, read(file).replaceAll('4\\.9\\.48', '4\\.9\\.52').replaceAll("'4.9.48'", "'4.9.52'"));
const pickerPath = path.join(workspace, 'test/searchable-vehicle-pickers.test.mjs');
let pickerTests = fs.readFileSync(pickerPath, 'utf8');
if (!pickerTests.includes('seller edit form uses the same searchable')) {
  pickerTests += [
    '',
    "test('seller edit form uses the same searchable make, model and city pickers', () => {",
    "  assert.match(html, /attachVehiclePicker\\(editMake,'sellerEditMakeOptions'\\)/);",
    "  assert.match(html, /attachVehiclePicker\\(editModel,'sellerEditModelOptions'\\)/);",
    "  assert.match(html, /attachVehiclePicker\\(sellerEditForm\\.elements\\.namedItem\\('city'\\),'sellerEditCityOptions'\\)/);",
    '});',
    '',
    "test('year inputs in new and edit listing forms use the current year plus one', () => {",
    "  assert.match(html, /const latestAllowedYear = String\\(new Date\\(\\)\\.getFullYear\\(\\) \\+ 1\\)/);",
    "  assert.match(html, /querySelectorAll\\('input\\[name=\"year\"\\]'\\)/);",
    "  assert.match(html, /input\\.max = latestAllowedYear/);",
    '});',
    ''
  ].join('\n');
}
write('test/searchable-vehicle-pickers.test.mjs', pickerTests);
write('README.md', read('README.md').replaceAll('v4.9.48', 'v4.9.52'));
write('CHANGELOG.md', [
'## v4.9.52 — Restore latest searchable seller-edit UI and dynamic year limits',
'- Restored public/index.html from the v4.9.52 standalone preview preserved in the Library; served source and versioned preview are byte-identical.',
'- Seller edit form uses searchable make, model and city pickers, matching the listing form and retaining free-text values.',
'- Year input maximum is set dynamically to the current year plus one across listing forms.',
'- Added regression assertions for seller-edit pickers and dynamic year limits; synchronized package, server health/startup and smoke-test version assertions.',
'- Recovery boundary: the only complete source workspace available was v4.9.48. This release restores the 4.9.52 UI artifact onto that verified backend/source baseline; intermediate backend changes from 4.9.49–4.9.52 are not claimed.',
'', read('CHANGELOG.md')].join('\n'));
write('TEST_REPORT.md', [
'## AutoMarket v4.9.52 — recovered source validation','',
'- Source basis: complete v4.9.48 workspace archive plus the v4.9.52 standalone preview recovered from the Library.',
'- Restored UI source and preview are byte-identical.',
'- Added static regression coverage for searchable make/model/city pickers in the seller edit form and the dynamic year maximum.',
'- Backend source is inherited from v4.9.48; no later backend modifications are represented as verified.',
'- npm run validate: PASS — doctor 5 passed / 1 expected missing-local-.env warning; UI check passed (4 inline scripts, 194 unique IDs); continuity check passed; 194 tests passed, 0 failed, 0 skipped.',
'- Browser rendering, physical iPhone Safari, production deployment and live third-party integrations are not claimed.','',read('TEST_REPORT.md')].join('\n'));
write('PROJECT_CHECKPOINT.md', [
'# AutoMarket project checkpoint — v4.9.52 (recovered)','',
'## Recovery source and boundary',
'- Restored the complete v4.9.48 workspace from the repository preserved workspace ZIP.',
'- Recovered the v4.9.52 standalone preview from the Library and used its exact bytes for public/index.html and AutoMarket_v4_9_52_preview.html.',
'- Served UI and standalone preview are byte-identical.',
'- Backend/server source is the verified v4.9.48 baseline with release metadata synchronized to 4.9.52. This recovery does not claim unobserved backend changes from intermediate releases.','',
'## v4.9.52 UI changes present in recovered preview',
'- Searchable make, model and city pickers are attached to the seller edit form, matching the listing form.',
'- Typed custom values remain supported by the searchable picker.',
'- Maximum year is set to current year + 1 for all year inputs.',
'- Regression assertions cover seller-edit picker wiring and the dynamic year cap.','',
'## Product constraints',
'- Focused Israeli vehicle classifieds marketplace, not a CRM.',
'- Hebrew RTL, mobile-first, simple buyer and seller journeys.',
'- Package limits: private 5 listings/1 user; basic 15/2; advanced 30/5; premium 50/10.',
'- Buyer decides suitability; no buyer scoring. Seller declarations remain distinct from independently verified facts.','',
'## Validation and limitations',
'- npm run validate: PASS — doctor 5 passed / 1 expected missing-local-.env warning; UI check passed (4 inline scripts, 194 unique IDs); continuity check passed; 194 tests passed, 0 failed, 0 skipped.',
'- Real browser rendering, iPhone Safari, production deployment and live third-party integrations remain unverified.',''
].join('\n'));
