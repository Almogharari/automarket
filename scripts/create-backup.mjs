import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));
const backupDir = path.resolve(process.env.AUTOMARKET_BACKUP_DIR || path.join(projectRoot, '..', 'backups'));
const archiveName = `AutoMarket_v${pkg.version.replaceAll('.', '_')}_workspace.zip`;
const archivePath = path.join(backupDir, archiveName);
const shaPath = `${archivePath}.sha256`;

if (!fs.existsSync(path.join(projectRoot, 'PROJECT_CHECKPOINT.md')) || !fs.existsSync(path.join(projectRoot, 'CONTINUITY_PROTOCOL.md'))) {
  throw new Error('Required checkpoint/continuity documents are missing; refusing to create an incomplete backup.');
}
if (fs.existsSync(archivePath)) throw new Error(`Refusing to overwrite existing backup: ${archivePath}`);

console.log('Running full project validation before backup...');
execFileSync('npm', ['run', 'validate'], { cwd: projectRoot, stdio: 'inherit' });

fs.mkdirSync(backupDir, { recursive: true });
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'automarket-backup-'));
const stagedProject = path.join(tempRoot, `AutoMarket_v${pkg.version.replaceAll('.', '_')}`);
fs.cpSync(projectRoot, stagedProject, {
  recursive: true,
  filter: (src) => { const rel = path.relative(projectRoot, src); if (rel === '') return true; const parts = rel.split(path.sep); if (parts.some((part) => ['node_modules', 'data'].includes(part))) return false; const name = path.basename(src); const currentPreview = `AutoMarket_v${pkg.version.replaceAll('.', '_')}_preview.html`; if (/^AutoMarket_v.+_preview\.html$/.test(name) && name !== currentPreview) return false; return true; },
});

let commit = 'unavailable';
try { commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: projectRoot, encoding: 'utf8' }).trim(); } catch {}
const manifest = {
  project: 'AutoMarket',
  version: pkg.version,
  createdAt: new Date().toISOString(),
  gitCommit: commit,
  validation: 'npm run validate passed immediately before archive creation',
  contents: ['source', 'tests', 'preview', 'README', 'CHANGELOG', 'PROJECT_CHECKPOINT', 'CONTINUITY_PROTOCOL', 'Git history when present'],
  excluded: ['.env', 'data/', 'node_modules/'],
};
fs.writeFileSync(path.join(stagedProject, 'BACKUP_MANIFEST.json'), `${JSON.stringify(manifest, null, 2)}\n`);

try {
  execFileSync('zip', ['-qr', archivePath, path.basename(stagedProject)], { cwd: tempRoot, stdio: 'inherit' });
  execFileSync('unzip', ['-tq', archivePath], { stdio: 'inherit' });
  const digest = crypto.createHash('sha256').update(fs.readFileSync(archivePath)).digest('hex');
  fs.writeFileSync(shaPath, `${digest}  ${archiveName}\n`);
  console.log(`Backup created and verified: ${archivePath}`);
  console.log(`SHA-256: ${digest}`);
  execFileSync(process.execPath, ['scripts/verify-backup.mjs'], { cwd: projectRoot, stdio: 'inherit' });
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}
