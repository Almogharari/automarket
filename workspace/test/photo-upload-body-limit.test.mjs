import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { request as httpRequest } from 'node:http';
import { randomBytes, randomUUID, createHash } from 'node:crypto';

let server, db, base, temp, uploadDir;
const digest = value => createHash('sha256').update(value).digest('hex');

before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-photo-body-limit-'));
  uploadDir = join(temp, 'uploads');
  await mkdir(uploadDir, { recursive: true });
  process.env.NODE_ENV = 'test';
  process.env.ADMIN_TOKEN = 'test-admin-token';
  process.env.AUTOMARKET_DB = join(temp, 'test.sqlite');
  process.env.AUTOMARKET_UPLOAD_DIR = uploadDir;
  const mod = await import('../server.mjs');
  server = mod.server; db = mod.db;
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
  if (temp) await rm(temp, { recursive: true, force: true });
});

test('oversized listing photo uploads return 413 without creating database rows or files', async () => {
  const ownerId = randomUUID(), listingId = randomUUID(), now = new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
    .run(ownerId, 'Photo Limit Owner', `${ownerId}@example.test`, '0501234567', 'test-only', now, 'private', '');
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(digest(token), ownerId, new Date(Date.now() + 86400000).toISOString(), now);
  db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(listingId, 'Toyota', 'Corolla', 2020, 90000, 50000, 1, 'חיפה', 'בדיקת מגבלת העלאה', '0501234567', 'pending_review', now, ownerId);
  try {
    const oversized = Buffer.alloc(5 * 1024 * 1024 + 1, 0x41);
    const response = await fetch(`${base}/api/me/listings/${listingId}/images`, {
      method: 'POST',
      headers: { cookie: `am_session=${token}`, 'content-type': 'image/png' },
      body: oversized
    });
    assert.equal(response.status, 413);
    assert.deepEqual(await response.json(), { error: 'body_too_large' });
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_images WHERE listing_id=?').get(listingId).n, 0,
      'oversized image payloads must not create image metadata');
    assert.deepEqual(await readdir(uploadDir), [],
      'oversized image payloads must not leave partial upload files');
  } finally {
    db.prepare('DELETE FROM listing_images WHERE listing_id=?').run(listingId);
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(ownerId);
    db.prepare('DELETE FROM users WHERE id=?').run(ownerId);
  }
});



test('declared oversized photo uploads are rejected before the request body is received', async () => {
  const ownerId = randomUUID(), listingId = randomUUID(), now = new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
    .run(ownerId, 'Declared Limit Owner', `${ownerId}@example.test`, '0501234567', 'test-only', now, 'private', '');
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(digest(token), ownerId, new Date(Date.now() + 86400000).toISOString(), now);
  db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(listingId, 'Toyota', 'Corolla', 2020, 90000, 50000, 1, 'חיפה', 'בדיקת דחייה מוקדמת', '0501234567', 'pending_review', now, ownerId);
  try {
    const response = await new Promise((resolve, reject) => {
      const req = httpRequest({
        hostname: '127.0.0.1',
        port: server.address().port,
        path: `/api/me/listings/${listingId}/images`,
        method: 'POST',
        headers: {
          cookie: `am_session=${token}`,
          'content-type': 'application/octet-stream',
          'content-length': String(5 * 1024 * 1024 + 1)
        }
      }, res => {
        const chunks = [];
        res.on('data', chunk => chunks.push(chunk));
        res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString('utf8') }));
      });
      req.on('error', reject);
      req.end();
    });
    assert.equal(response.status, 413);
    assert.deepEqual(JSON.parse(response.body), { error: 'body_too_large' });
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_images WHERE listing_id=?').get(listingId).n, 0,
      'declared oversized payloads must not create image metadata');
    assert.deepEqual(await readdir(uploadDir), [],
      'early rejection must not leave upload files');
  } finally {
    db.prepare('DELETE FROM listing_images WHERE listing_id=?').run(listingId);
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(ownerId);
    db.prepare('DELETE FROM users WHERE id=?').run(ownerId);
  }
});

test('chunked photo uploads without Content-Length are stopped at the streaming limit', async () => {
  const ownerId = randomUUID(), listingId = randomUUID(), now = new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
    .run(ownerId, 'Chunked Photo Owner', `${ownerId}@example.test`, '0501234567', 'test-only', now, 'private', '');
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(digest(token), ownerId, new Date(Date.now() + 86400000).toISOString(), now);
  db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(listingId, 'Toyota', 'Corolla', 2020, 90000, 50000, 1, 'חיפה', 'בדיקת העלאה במקטעים', '0501234567', 'pending_review', now, ownerId);
  try {
    const payload = Buffer.alloc(5 * 1024 * 1024 + 1, 0x41);
    const response = await new Promise((resolve, reject) => {
      const req = httpRequest({
        hostname: '127.0.0.1',
        port: server.address().port,
        path: `/api/me/listings/${listingId}/images`,
        method: 'POST',
        headers: {
          cookie: `am_session=${token}`,
          'content-type': 'application/octet-stream',
          'transfer-encoding': 'chunked'
        }
      }, res => {
        const chunks = [];
        res.on('data', chunk => chunks.push(chunk));
        res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString('utf8') }));
      });
      req.on('error', reject);
      req.end(payload);
    });
    assert.equal(response.status, 413);
    assert.deepEqual(JSON.parse(response.body), { error: 'body_too_large' });
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_images WHERE listing_id=?').get(listingId).n, 0,
      'chunked oversized payloads must not create image metadata');
    assert.deepEqual(await readdir(uploadDir), [],
      'chunked oversized payloads must not leave partial upload files');
  } finally {
    db.prepare('DELETE FROM listing_images WHERE listing_id=?').run(listingId);
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(ownerId);
    db.prepare('DELETE FROM users WHERE id=?').run(ownerId);
  }
});
