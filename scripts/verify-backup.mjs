import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));
const backupDir = path.resolve(process.env.AUTOMARKET_BACKUP_DIR || path.join(projectRoot, '..', 'backups'));
const name = `AutoMarket_v${pkg.version.replaceAll('.', '_')}_workspace.zip`;
const archive = path.join(backupDir, name);
const shaFile = `${archive}.sha256`;
if (!fs.existsSync(archive) || !fs.existsSync(shaFile)) throw new Error(`Backup or SHA file missing for ${pkg.version}`);
const expected = fs.readFileSync(shaFile, 'utf8').trim().split(/\s+/)[0];
const actual = crypto.createHash('sha256').update(fs.readFileSync(archive)).digest('hex');
if (expected !== actual) throw new Error('SHA-256 mismatch: archive may be damaged or changed.');
execFileSync('unzip', ['-tq', archive], { stdio: 'inherit' });

const restoreRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'automarket-restore-check-'));
try {
  execFileSync('unzip', ['-q', archive, '-d', restoreRoot], { stdio: 'inherit' });
  const entries = fs.readdirSync(restoreRoot, { withFileTypes: true }).filter(entry => entry.isDirectory());
  if (entries.length !== 1) throw new Error(`Expected one project directory in archive; found ${entries.length}.`);
  const restoredRoot = path.join(restoreRoot, entries[0].name);
  const restoredPackage = JSON.parse(fs.readFileSync(path.join(restoredRoot, 'package.json'), 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(path.join(restoredRoot, 'BACKUP_MANIFEST.json'), 'utf8'));
  if (restoredPackage.version !== pkg.version) throw new Error(`Restored package version mismatch: ${restoredPackage.version}.`);
  if (manifest.project !== 'AutoMarket' || manifest.version !== pkg.version) throw new Error('Embedded backup manifest does not match the release.');
  const previewName = `AutoMarket_v${pkg.version.replaceAll('.', '_')}_preview.html`;
  const sourceHtml = fs.readFileSync(path.join(restoredRoot, 'public', 'index.html'));
  const previewHtml = fs.readFileSync(path.join(restoredRoot, previewName));
  if (!sourceHtml.equals(previewHtml)) throw new Error('Restored preview does not match public/index.html.');
  for (const required of ['server.mjs', 'README.md', 'CHANGELOG.md', 'PROJECT_CHECKPOINT.md', 'CONTINUITY_PROTOCOL.md', 'TEST_REPORT.md', 'test', 'scripts']) {
    if (!fs.existsSync(path.join(restoredRoot, required))) throw new Error(`Restored archive is missing ${required}.`);
  }
  const restoredCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: restoredRoot, encoding: 'utf8' }).trim();
  if (!manifest.gitCommit || manifest.gitCommit === 'unavailable' || manifest.gitCommit !== restoredCommit) throw new Error('Embedded Git commit does not match restored Git history.');
  const restoredDirty = execFileSync('git', ['status', '--porcelain'], { cwd: restoredRoot, encoding: 'utf8' }).trim();
  if (restoredDirty) throw new Error(`Restored archive contains changes outside its recorded Git commit:\n${restoredDirty}`);
  console.log(`PASS clean restore — ${entries[0].name}`);
  console.log(`PASS release manifest — AutoMarket ${pkg.version}, commit ${restoredCommit.slice(0, 12)}`);
  console.log('PASS restored Git tree — clean and identical to recorded commit');
  console.log(`PASS preview/source identity — ${previewName}`);
  console.log(`Verified ${name}: SHA-256, ZIP integrity and clean-restore contents are valid.`);
} finally {
  fs.rmSync(restoreRoot, { recursive: true, force: true });
}
