import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { randomBytes, randomUUID, createHash } from 'node:crypto';

let server, db, base, temp;
before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-photo-review-'));
  process.env.NODE_ENV = 'test';
  process.env.ADMIN_TOKEN = 'test-admin-token';
  process.env.AUTOMARKET_DB = join(temp, 'test.sqlite');
  process.env.AUTOMARKET_UPLOAD_DIR = join(temp, 'uploads');
  const mod = await import('../server.mjs');
  server = mod.server; db = mod.db;
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
  if (temp) await rm(temp, { recursive: true, force: true });
});

test('changing or removing photos on a published listing atomically returns it to review with an audit trail', async () => {
  const userId = randomUUID(), listingId = randomUUID(), now = new Date().toISOString();
  const token = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const imageA = randomUUID(), imageB = randomUUID();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
    .run(userId, 'Photo Seller', `photo-${userId}@example.test`, '0501234567', 'test-only', now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(tokenHash, userId, new Date(Date.now() + 86400000).toISOString(), now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)")
    .run(listingId, 'Toyota', 'Corolla', 2022, 99000, 24000, 1, 'חיפה', 'רכב שמור עם תיעוד טיפולים מלא', '0501234567', now, userId);
  const insertImage = db.prepare('INSERT INTO listing_images(id,listing_id,owner_id,mime,ext,size,created_at,content_hash,sort_order) VALUES(?,?,?,?,?,?,?,?,?)');
  insertImage.run(imageA, listingId, userId, 'image/png', '.png', 128, now, 'hash-a-' + imageA, 0);
  insertImage.run(imageB, listingId, userId, 'image/png', '.png', 128, now, 'hash-b-' + imageB, 1);
  const headers = { cookie: `am_session=${token}`, 'content-type': 'application/json' };
  try {
    const reordered = await fetch(`${base}/api/me/listings/${listingId}/images/order`, {
      method: 'PUT', headers, body: JSON.stringify({ image_ids: [imageB, imageA] })
    });
    assert.equal(reordered.status, 200);
    assert.deepEqual((await reordered.json()).images.map(x => x.id), [imageB, imageA]);
    assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(listingId).status, 'pending_review');
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM listing_review_history WHERE listing_id=? AND decision='resubmitted'").get(listingId).n, 1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM listing_activity WHERE listing_id=? AND action='cover_photo_changed'").get(listingId).n, 1);

    db.prepare("UPDATE listings SET status='published' WHERE id=?").run(listingId);
    const removed = await fetch(`${base}/api/me/images/${imageA}`, { method: 'DELETE', headers: { cookie: `am_session=${token}` } });
    assert.equal(removed.status, 200);
    assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(listingId).status, 'pending_review');
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_images WHERE listing_id=?').get(listingId).n, 1);
    assert.equal(db.prepare('SELECT sort_order FROM listing_images WHERE id=?').get(imageB).sort_order, 0);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM listing_activity WHERE listing_id=? AND action='photo_removed'").get(listingId).n, 1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM listing_review_history WHERE listing_id=? AND decision='resubmitted'").get(listingId).n, 2);

    db.prepare("UPDATE listings SET status='published' WHERE id=?").run(listingId);
    const png = Buffer.alloc(128); Buffer.from([137,80,78,71,13,10,26,10]).copy(png);
    const uploaded = await fetch(`${base}/api/me/listings/${listingId}/images`, {
      method: 'POST', headers: { cookie: `am_session=${token}`, 'content-type': 'application/octet-stream' }, body: png
    });
    assert.equal(uploaded.status, 201);
    assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(listingId).status, 'pending_review');
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM listing_activity WHERE listing_id=? AND action='photos_updated'").get(listingId).n, 1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM listing_review_history WHERE listing_id=? AND decision='resubmitted'").get(listingId).n, 3);
  } finally {
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM users WHERE id=?').run(userId);
  }
});



test('photo upload rechecks listing status after receiving the body before writing the image', async () => {
  const userId = randomUUID(), listingId = randomUUID(), now = new Date().toISOString();
  const token = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
    .run(userId, 'Concurrent Photo Seller', `concurrent-photo-${userId}@example.test`, '0501234567', 'test-only', now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(tokenHash, userId, new Date(Date.now() + 86400000).toISOString(), now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'pending_review',?,?)")
    .run(listingId, 'Mazda', '3', 2022, 88000, 30000, 1, 'חיפה', 'מודעה בבדיקה', '0501234567', now, userId);
  let statusChangedDuringUpload = false;
  const path = `/api/me/listings/${listingId}/images`;
  const publishOnBodyEnd = req => {
    if (req.method === 'POST' && req.url === path) {
      req.once('end', () => {
        db.prepare("UPDATE listings SET status='published' WHERE id=?").run(listingId);
        statusChangedDuringUpload = true;
      });
    }
  };
  server.once('request', publishOnBodyEnd);
  const png = Buffer.alloc(128); Buffer.from([137,80,78,71,13,10,26,10]).copy(png);
  try {
    const uploaded = await fetch(base + path, {
      method: 'POST',
      headers: { cookie: `am_session=${token}`, 'content-type': 'application/octet-stream' },
      body: png
    });
    assert.equal(statusChangedDuringUpload, true, 'the listing was published after the upload route began reading its body');
    assert.equal(uploaded.status, 201);
    const result = await uploaded.json();
    assert.equal(result.status, 'pending_review');
    assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(listingId).status, 'pending_review',
      'a photo added during concurrent publication must return the listing to review');
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_images WHERE listing_id=?').get(listingId).n, 1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM listing_review_history WHERE listing_id=? AND decision='resubmitted'").get(listingId).n, 1);
  } finally {
    server.removeListener('request', publishOnBodyEnd);
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM users WHERE id=?').run(userId);
  }
});

test('unpublished listing photos are private to the seller account until publication', async () => {
  const ownerId = randomUUID(), outsiderId = randomUUID(), listingId = randomUUID(), imageId = randomUUID();
  const now = new Date().toISOString();
  const ownerToken = randomBytes(32).toString('base64url'), outsiderToken = randomBytes(32).toString('base64url');
  const ownerHash = createHash('sha256').update(ownerToken).digest('hex');
  const outsiderHash = createHash('sha256').update(outsiderToken).digest('hex');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
    .run(ownerId, 'Private Photo Owner', `private-photo-${ownerId}@example.test`, '0501234567', 'test-only', now);
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
    .run(outsiderId, 'Unrelated Viewer', `private-photo-${outsiderId}@example.test`, '0507654321', 'test-only', now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(ownerHash, ownerId, new Date(Date.now()+86400000).toISOString(), now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(outsiderHash, outsiderId, new Date(Date.now()+86400000).toISOString(), now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'pending_review',?,?)")
    .run(listingId, 'Kia', 'Niro', 2023, 110000, 18000, 1, 'חיפה', 'מודעה בבדיקה', '0501234567', now, ownerId);
  db.prepare('INSERT INTO listing_images(id,listing_id,owner_id,mime,ext,size,created_at,content_hash,sort_order) VALUES(?,?,?,?,?,?,?,?,?)')
    .run(imageId, listingId, ownerId, 'image/png', '.png', 128, now, `private-${imageId}`, 0);
  const imageBytes = Buffer.alloc(128); Buffer.from([137,80,78,71,13,10,26,10]).copy(imageBytes);
  await mkdir(join(temp, 'uploads'), { recursive: true });
  await writeFile(join(temp, 'uploads', imageId + '.png'), imageBytes);
  const url = `${base}/media/${imageId}`;
  try {
    assert.equal((await fetch(url)).status, 404, 'anonymous users cannot fetch pending-review photos');
    assert.equal((await fetch(url, { headers:{ cookie:`am_session=${ownerToken}` } })).status, 200, 'the listing owner can preview their pending photo');
    assert.equal((await fetch(url, { headers:{ cookie:`am_session=${outsiderToken}` } })).status, 404, 'another account cannot fetch the private photo');
    db.prepare("UPDATE listings SET status='paused' WHERE id=?").run(listingId);
    assert.equal((await fetch(url)).status, 404, 'paused listing photos are not public');
    db.prepare("UPDATE listings SET status='published' WHERE id=?").run(listingId);
    const publicResponse = await fetch(url);
    assert.equal(publicResponse.status, 200, 'published listing photos remain publicly accessible');
    assert.equal(publicResponse.headers.get('cache-control'), 'public, max-age=3600');
    db.prepare("UPDATE listings SET status='deleted' WHERE id=?").run(listingId);
    assert.equal((await fetch(url, { headers:{ cookie:`am_session=${ownerToken}` } })).status, 404, 'deleted listing photos are unavailable even to the owner');
  } finally {
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?)').run(ownerId, outsiderId);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(ownerId, outsiderId);
  }
});
