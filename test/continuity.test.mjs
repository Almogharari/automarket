import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('release metadata, preview and continuity handoff remain synchronized', () => {
  const pkg = JSON.parse(read('package.json'));
  const v = pkg.version;
  const html = read('public/index.html');
  const previewName = `AutoMarket_v${v.replaceAll('.', '_')}_preview.html`;
  assert.equal(read(previewName), html, 'preview must be byte-identical to public source');
  assert.ok(read('server.mjs').includes(`version:'${v}'`), 'health endpoint must match package version');
  assert.ok(read('server.mjs').includes(`AutoMarket v${v} on http://localhost:`), 'startup log must match package version');
  assert.ok(html.includes(`גרסת אבטיפוס ${v}`), 'visible footer must match package version');
  for (const file of ['PROJECT_CHECKPOINT.md','CONTINUITY_PROTOCOL.md','CHANGELOG.md','TEST_REPORT.md','README.md','RECOVERY_NOTES.md']) {
    assert.ok(fs.existsSync(path.join(root,file)), `missing handoff artifact: ${file}`);
  }
  assert.equal(pkg.scripts['continuity-check'], 'node scripts/continuity-check.mjs');
  assert.match(pkg.scripts.validate, /continuity-check/);
});

test('backup verification performs a clean restore and validates the embedded release identity', () => {
  const verifier = read('scripts/verify-backup.mjs');
  const creator = read('scripts/create-backup.mjs');
  assert.match(verifier, /unzip', \['-q', archive, '-d', restoreRoot\]/);
  assert.match(verifier, /manifest\.gitCommit !== restoredCommit/);
  assert.match(verifier, /git', \['status', '--porcelain'\]/);
  assert.match(verifier, /Restored archive contains changes outside its recorded Git commit/);
  assert.match(verifier, /sourceHtml\.equals\(previewHtml\)/);
  assert.match(creator, /scripts\/verify-backup\.mjs/);
  assert.match(creator, /git', \['status', '--porcelain'\]/);
  assert.match(creator, /Working tree is not clean/);
  assert.match(creator, /Keep every Git-tracked release artifact/);
  assert.doesNotMatch(creator, /name !== currentPreview/);
});
