import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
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
