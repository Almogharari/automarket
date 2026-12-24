import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const key = 'test-only-backup-encryption-key-at-least-32';
let temp, dbPath, uploadPath, backupPath, snapshot;

function run(script, extra = {}) {
  return spawnSync(process.execPath, [join(root, 'scripts', script)], {
    cwd: root, encoding: 'utf8',
    env: { ...process.env, AUTOMARKET_DB: dbPath, AUTOMARKET_UPLOAD_DIR: uploadPath, AUTOMARKET_BACKUP_DIR: backupPath, AUTOMARKET_BACKUP_KEY: key, ...extra }
  });
}

before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-live-backup-'));
  dbPath = join(temp, 'live', 'automarket.sqlite');
  uploadPath = join(temp, 'live', 'uploads');
  backupPath = join(temp, 'backups');
  await mkdir(uploadPath, { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('CREATE TABLE sample(id INTEGER PRIMARY KEY, value TEXT NOT NULL); INSERT INTO sample(value) VALUES("before backup");');
  db.close();
  await writeFile(join(uploadPath, 'car-photo.jpg'), Buffer.from('fake-image-bytes'));
  const result = run('backup-live-data.mjs', { AUTOMARKET_BACKUP_QUIESCED: 'YES' });
  assert.equal(result.status, 0, result.stderr + result.stdout);
  const entries = await readdir(backupPath);
  snapshot = join(backupPath, entries.find(x => x.startsWith('automarket-data-')));
});

after(async () => { if (temp) await rm(temp, { recursive: true, force: true }); });

test('live data backup requires an explicit stopped-service confirmation', () => {
  const result = run('backup-live-data.mjs', { AUTOMARKET_BACKUP_QUIESCED: '' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Stop the AutoMarket service first/);
});

test('backup encrypts SQLite and uploaded photos and restores both with integrity checks', async () => {
  const manifest = JSON.parse(await readFile(join(snapshot, 'manifest.json'), 'utf8'));
  assert.equal(manifest.format, 'automarket-encrypted-data-backup-v1');
  assert.equal(manifest.files.length, 2);
  const encryptedPhoto = await readFile(join(snapshot, 'uploads', 'car-photo.jpg.enc'));
  assert.notEqual(encryptedPhoto.toString(), 'fake-image-bytes');

  const restoreDb = join(temp, 'restored', 'automarket.sqlite');
  const restoreUploads = join(temp, 'restored', 'uploads');
  await mkdir(restoreUploads, { recursive: true });
  const result = spawnSync(process.execPath, [join(root, 'scripts', 'restore-live-data.mjs')], {
    cwd: root, encoding: 'utf8',
    env: { ...process.env, AUTOMARKET_RESTORE_SOURCE: snapshot, AUTOMARKET_DB: restoreDb, AUTOMARKET_UPLOAD_DIR: restoreUploads, AUTOMARKET_BACKUP_KEY: key, AUTOMARKET_RESTORE_CONFIRM: 'YES' }
  });
  assert.equal(result.status, 0, result.stderr + result.stdout);
  const db = new DatabaseSync(restoreDb);
  assert.equal(db.prepare('SELECT value FROM sample WHERE id=1').get().value, 'before backup');
  assert.equal(Object.values(db.prepare('PRAGMA integrity_check').get())[0], 'ok');
  db.close();
  assert.equal((await readFile(join(restoreUploads, 'car-photo.jpg'))).toString(), 'fake-image-bytes');
});

test('restore rejects an incorrect encryption key without installing partial data', async () => {
  const restoreDb = join(temp, 'wrong-key', 'automarket.sqlite');
  const restoreUploads = join(temp, 'wrong-key', 'uploads');
  await mkdir(restoreUploads, { recursive: true });
  const result = spawnSync(process.execPath, [join(root, 'scripts', 'restore-live-data.mjs')], {
    cwd: root, encoding: 'utf8',
    env: { ...process.env, AUTOMARKET_RESTORE_SOURCE: snapshot, AUTOMARKET_DB: restoreDb, AUTOMARKET_UPLOAD_DIR: restoreUploads, AUTOMARKET_BACKUP_KEY: 'wrong-encryption-key-that-is-long-enough', AUTOMARKET_RESTORE_CONFIRM: 'YES' }
  });
  assert.notEqual(result.status, 0);
  await assert.rejects(readFile(restoreDb), { code: 'ENOENT' });
  assert.deepEqual(await readdir(restoreUploads), []);
});

test('restore requires explicit confirmation before touching target paths', async () => {
  const restoreDb = join(temp, 'unconfirmed', 'automarket.sqlite');
  const restoreUploads = join(temp, 'unconfirmed', 'uploads');
  const result = spawnSync(process.execPath, [join(root, 'scripts', 'restore-live-data.mjs')], {
    cwd: root, encoding: 'utf8',
    env: { ...process.env, AUTOMARKET_RESTORE_SOURCE: snapshot, AUTOMARKET_DB: restoreDb, AUTOMARKET_UPLOAD_DIR: restoreUploads, AUTOMARKET_BACKUP_KEY: key, AUTOMARKET_RESTORE_CONFIRM: '' }
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /AUTOMARKET_RESTORE_CONFIRM=YES/);
});
