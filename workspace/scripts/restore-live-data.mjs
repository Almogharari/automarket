import { DatabaseSync } from 'node:sqlite';
import { createDecipheriv, createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
import { access, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, sep, resolve } from 'node:path';

const source = process.env.AUTOMARKET_RESTORE_SOURCE || '';
const dbPath = process.env.AUTOMARKET_DB || '';
const uploadPath = process.env.AUTOMARKET_UPLOAD_DIR || '';
const secret = process.env.AUTOMARKET_BACKUP_KEY || '';
if (process.env.AUTOMARKET_RESTORE_CONFIRM !== 'YES') throw new Error('Set AUTOMARKET_RESTORE_CONFIRM=YES only after stopping AutoMarket and confirming the restore targets.');
for (const [label, value] of [['AUTOMARKET_RESTORE_SOURCE', source], ['AUTOMARKET_DB', dbPath], ['AUTOMARKET_UPLOAD_DIR', uploadPath]]) {
  if (!value || !isAbsolute(value)) throw new Error(`${label} must be an absolute path.`);
}
if (secret.length < 32) throw new Error('AUTOMARKET_BACKUP_KEY must contain at least 32 characters.');
const snapshot = resolve(source), targetDb = resolve(dbPath), targetUploads = resolve(uploadPath);
const inside = (parent, child) => { const rel = relative(parent, child); return rel === '' || (!rel.startsWith('..' + sep) && rel !== '..' && !isAbsolute(rel)); };
if (inside(snapshot, targetDb) || inside(snapshot, targetUploads) || inside(targetUploads, targetDb) || inside(targetDb, targetUploads)) throw new Error('Restore targets must be separate from the backup and from each other.');
try { await access(targetDb); throw new Error('Restore refuses to overwrite an existing database file.'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
let uploadExists = false;
try {
  const info = await lstat(targetUploads);
  if (!info.isDirectory() || info.isSymbolicLink() || (await readdir(targetUploads)).length) throw new Error('Restore upload target must be absent or an empty directory.');
  uploadExists = true;
} catch (error) { if (error.code !== 'ENOENT') throw error; }
const manifest = JSON.parse(await readFile(join(snapshot, 'manifest.json'), 'utf8'));
if (manifest.format !== 'automarket-encrypted-data-backup-v1' || manifest.encryption !== 'AES-256-GCM' || manifest.key_derivation !== 'scrypt' || !Array.isArray(manifest.files)) throw new Error('Unsupported or invalid backup manifest.');
const key = scryptSync(secret, Buffer.from(manifest.salt, 'base64'), 32);
const suppliedHmac = Buffer.from(String(manifest.manifest_hmac || ''), 'hex');
const { manifest_hmac: _manifestHmac, ...unsignedManifest } = manifest;
const expectedHmac = createHmac('sha256', key).update(JSON.stringify(unsignedManifest)).digest();
if (suppliedHmac.length !== expectedHmac.length || !timingSafeEqual(suppliedHmac, expectedHmac)) throw new Error('Backup manifest authentication failed.');
const dbParent = dirname(targetDb), uploadParent = dirname(targetUploads);
await mkdir(dbParent, { recursive: true });
await mkdir(uploadParent, { recursive: true });
const dbStageRoot = await mkdtemp(join(dbParent, '.automarket-restore-db-'));
const uploadStageRoot = await mkdtemp(join(uploadParent, '.automarket-restore-uploads-'));
const stagedDb = join(dbStageRoot, 'database.sqlite'), stagedUploads = join(uploadStageRoot, 'uploads');
let installedDb = false;
try {
  await mkdir(stagedUploads, { recursive: true });
  const seenPaths = new Set();
  for (const entry of manifest.files) {
    if (seenPaths.has(entry.path)) throw new Error('Duplicate path in backup manifest.');
    seenPaths.add(entry.path);
    if ((entry.path === 'database.sqlite' && entry.encrypted_path !== 'database.sqlite.enc') || (entry.path.startsWith('uploads/') && entry.encrypted_path !== entry.path + '.enc')) throw new Error('Backup manifest path mapping is invalid.');
    if (typeof entry.path !== 'string' || typeof entry.encrypted_path !== 'string' || !/^[a-f0-9]{64}$/.test(entry.sha256)) throw new Error('Invalid file entry in backup manifest.');
    const relativeEncrypted = entry.encrypted_path.split('/');
    if (relativeEncrypted.some(part => !part || part === '.' || part === '..' || part.includes('\\'))) throw new Error('Unsafe path in backup manifest.');
    const encryptedFile = join(snapshot, ...relativeEncrypted);
    const encryptedInfo = await lstat(encryptedFile);
    if (!encryptedInfo.isFile() || encryptedInfo.isSymbolicLink()) throw new Error('Encrypted backup entries must be regular files.');
    const encrypted = await readFile(encryptedFile);
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(entry.iv, 'base64'));
    decipher.setAuthTag(Buffer.from(entry.auth_tag, 'base64'));
    const plain = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    if (plain.length !== entry.size || createHash('sha256').update(plain).digest('hex') !== entry.sha256) throw new Error(`Backup integrity check failed: ${entry.path}`);
    if (entry.path === 'database.sqlite') {
      await writeFile(stagedDb, plain, { flag: 'wx', mode: 0o600 });
    } else if (entry.path.startsWith('uploads/')) {
      const rel = entry.path.slice('uploads/'.length).split('/');
      if (rel.some(part => !part || part === '.' || part === '..' || part.includes('\\'))) throw new Error('Unsafe upload path in backup manifest.');
      const target = join(stagedUploads, ...rel);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, plain, { flag: 'wx', mode: 0o600 });
    } else throw new Error(`Unexpected backup path: ${entry.path}`);
  }
  try { await access(stagedDb); } catch { throw new Error('Backup does not contain a database snapshot.'); }
  const db = new DatabaseSync(stagedDb);
  try {
    const integrity = db.prepare('PRAGMA integrity_check').get();
    if (Object.values(integrity || {})[0] !== 'ok') throw new Error('Restored SQLite integrity check failed.');
    const foreignKeys = db.prepare('PRAGMA foreign_key_check').all();
    if (foreignKeys.length) throw new Error('Restored SQLite foreign-key check failed.');
  } finally { db.close(); }
  await rename(stagedDb, targetDb);
  installedDb = true;
  if (uploadExists) await rm(targetUploads, { recursive: true, force: true });
  await rename(stagedUploads, targetUploads);
  console.log(`PASS restored AutoMarket data snapshot from ${snapshot}`);
  console.log(`Database: ${targetDb}; uploads: ${targetUploads}`);
} catch (error) {
  if (installedDb) await rm(targetDb, { force: true });
  throw error;
} finally {
  await rm(dbStageRoot, { recursive: true, force: true });
  await rm(uploadStageRoot, { recursive: true, force: true });
}
