import fs from 'node:fs';
import path from 'node:path';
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
console.log(`Verified ${name}: SHA-256 matches and ZIP integrity is valid.`);
