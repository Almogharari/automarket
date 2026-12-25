import { DatabaseSync } from 'node:sqlite';
import { createCipheriv, createHash, createHmac, randomBytes, scryptSync } from 'node:crypto';
import { access, cp, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { uploadSnapshotToS3 } from './offsite-s3-backup.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const dbPath = process.env.AUTOMARKET_DB || '';
const uploadPath = process.env.AUTOMARKET_UPLOAD_DIR || '';
const backupPath = process.env.AUTOMARKET_BACKUP_DIR || '';
const secret = process.env.AUTOMARKET_BACKUP_KEY || '';
const retention = Number(process.env.AUTOMARKET_BACKUP_RETENTION || 14);
if (process.env.AUTOMARKET_BACKUP_QUIESCED !== 'YES') throw new Error('Stop the AutoMarket service first and set AUTOMARKET_BACKUP_QUIESCED=YES.');
for (const [label, value] of [['AUTOMARKET_DB', dbPath], ['AUTOMARKET_UPLOAD_DIR', uploadPath], ['AUTOMARKET_BACKUP_DIR', backupPath]]) {
  if (!value || !isAbsolute(value)) throw new Error(`${label} must be an absolute path.`);
}
if (secret.length < 32) throw new Error('AUTOMARKET_BACKUP_KEY must contain at least 32 characters.');
if (!Number.isInteger(retention) || retention < 1 || retention > 365) throw new Error('AUTOMARKET_BACKUP_RETENTION must be between 1 and 365.');
const dbFile = resolve(dbPath), uploads = resolve(uploadPath), backups = resolve(backupPath);
const inside = (parent, child) => { const rel = relative(parent, child); return rel === '' || (!rel.startsWith('..' + sep) && rel !== '..' && !isAbsolute(rel)); };
if (inside(uploads, backups) || inside(backups, uploads) || inside(dirname(dbFile), backups)) throw new Error('Backup storage must be separate from the live database and upload storage.');
await access(dbFile);
const dbInfo = await lstat(dbFile);
if (!dbInfo.isFile() || dbInfo.isSymbolicLink()) throw new Error('AUTOMARKET_DB must be a regular file, not a symlink.');
const uploadInfo = await lstat(uploads);
if (!uploadInfo.isDirectory() || uploadInfo.isSymbolicLink()) throw new Error('AUTOMARKET_UPLOAD_DIR must be a real directory, not a symlink.');
const db = new DatabaseSync(dbFile);
try {
  const integrity = db.prepare('PRAGMA integrity_check').get();
  if (Object.values(integrity || {})[0] !== 'ok') throw new Error('Live SQLite integrity check failed.');
  const checkpoint = db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get();
  if (Number(checkpoint?.busy || 0) !== 0) throw new Error('SQLite WAL checkpoint is busy; stop all application processes and retry.');
} finally {
  db.close();
}
await access(uploads);
await mkdir(backups, { recursive: true });
const salt = randomBytes(16);
const key = scryptSync(secret, salt, 32);
const stamp = new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-');
const name = `automarket-data-${stamp}-${randomBytes(3).toString('hex')}`;
const staging = await mkdtemp(join(backups, '.automarket-data-staging-'));
const destination = join(backups, name);
const files = [];

async function collect(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const absolute = join(directory, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    const info = await lstat(absolute);
    if (info.isSymbolicLink()) throw new Error(`Symbolic links are not allowed in live data: ${rel}`);
    if (info.isDirectory()) await collect(absolute, rel);
    else if (info.isFile()) files.push({ source: absolute, path: `uploads/${rel}` });
    else throw new Error(`Unsupported file type in uploads: ${rel}`);
  }
}

try {
  files.push({ source: dbFile, path: 'database.sqlite' });
  await collect(uploads);
  for (const file of files) {
    const plain = await readFile(file.source);
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
    const authTag = cipher.getAuthTag();
    const encryptedPath = `${file.path}.enc`;
    const target = join(staging, ...encryptedPath.split('/'));
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, encrypted, { flag: 'wx', mode: 0o600 });
    file.manifest = {
      path: file.path,
      encrypted_path: encryptedPath,
      size: plain.length,
      sha256: createHash('sha256').update(plain).digest('hex'),
      iv: iv.toString('base64'),
      auth_tag: authTag.toString('base64')
    };
  }
  const manifest = {
    format: 'automarket-encrypted-data-backup-v1',
    app_version: pkg.version,
    created_at: new Date().toISOString(),
    encryption: 'AES-256-GCM',
    key_derivation: 'scrypt',
    salt: salt.toString('base64'),
    files: files.map(file => file.manifest)
  };
  manifest.manifest_hmac = createHmac('sha256', key).update(JSON.stringify(manifest)).digest('hex');
  await writeFile(join(staging, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  await rename(staging, destination);
  const snapshots = (await readdir(backups, { withFileTypes: true }))
    .filter(entry => entry.isDirectory() && entry.name.startsWith('automarket-data-'))
    .map(entry => entry.name).sort().reverse();
  for (const old of snapshots.slice(retention)) await rm(join(backups, old), { recursive: true, force: true });
  try {
    const remote = await uploadSnapshotToS3(destination);
    if (remote) console.log(`PASS encrypted off-site backup: s3://${remote.bucket}/${remote.manifestKey} (${remote.filesUploaded} files; manifest uploaded last)`);
    else console.log('SKIP off-site backup is not configured; encrypted snapshot is stored locally only.');
  } catch (error) {
    throw new Error(`Local encrypted snapshot remains available at ${destination}; off-site upload failed: ${error.message}`);
  }
  console.log(`PASS encrypted data backup: ${destination}`);
  console.log(`Files protected: ${files.length}; retention: ${retention}`);
} catch (error) {
  await rm(staging, { recursive: true, force: true });
  throw error;
}
