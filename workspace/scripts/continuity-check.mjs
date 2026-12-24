import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const pkg = JSON.parse(read('package.json'));
const version = pkg.version;
const versionUnderscore = version.replaceAll('.', '_');
const required = [
  'server.mjs', 'public/index.html', `AutoMarket_v${versionUnderscore}_preview.html`,
  'README.md', 'CHANGELOG.md', 'PROJECT_CHECKPOINT.md', 'CONTINUITY_PROTOCOL.md',
  'RECOVERY_NOTES.md', 'TEST_REPORT.md', 'scripts/create-backup.mjs',
  'scripts/production-preflight.mjs', 'scripts/backup-live-data.sh',
  'scripts/mobile-browser-check.mjs',
  'PRODUCTION_READINESS.md',
  'test/admin-authorization.test.mjs',
  'test/production-preflight.test.mjs',
  'scripts/verify-backup.mjs', 'scripts/continuity-check.mjs',
];
const missing = required.filter((name) => !fs.existsSync(path.join(root, name)));
if (missing.length) throw new Error(`Missing continuity artifacts: ${missing.join(', ')}`);

const server = read('server.mjs');
const html = read('public/index.html');
const preview = read(`AutoMarket_v${versionUnderscore}_preview.html`);
const checks = [
  ['health endpoint version', server.includes(`version:'${version}'`)],
  ['startup version', server.includes(`AutoMarket v${version} on http://localhost:`)],
  ['visible footer version', html.includes(`גרסת אבטיפוס ${version}`)],
  ['preview/source identity', preview === html],
];
const failed = checks.filter(([, passed]) => !passed);
for (const [name, passed] of checks) console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
if (failed.length) throw new Error(`Continuity check failed: ${failed.map(([name]) => name).join(', ')}`);
console.log(`Continuity check passed for AutoMarket ${version}; ${required.length} handoff artifacts present.`);
