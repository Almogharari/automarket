import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { randomBytes, randomUUID, createHash } from 'node:crypto';

let server, db, base, temp;
before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-review-journey-'));
  process.env.NODE_ENV = 'test';
  process.env.ADMIN_TOKEN = 'test-admin-token';
  process.env.AUTOMARKET_DB = join(temp, 'test.sqlite');
  process.env.AUTOMARKET_UPLOAD_DIR = join(temp, 'uploads');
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

test('seller review journey connects correction, rejection, notifications and a corrected replacement listing', async () => {
  const userId = randomUUID(), listingId = randomUUID(), now = new Date().toISOString();
  const token = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
    .run(userId, 'Review Journey Seller', `review-journey-${userId}@example.test`, '0501234567', 'test-only', now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(tokenHash, userId, new Date(Date.now() + 86400000).toISOString(), now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'pending_review',?,?)")
    .run(listingId, 'Honda', 'Civic', 2021, 85000, 43000, 1, 'נתניה', 'רכב שמור', '0501234567', now, userId);

  const sellerHeaders = { cookie: `am_session=${token}`, 'content-type': 'application/json' };
  const adminHeaders = { 'content-type': 'application/json', 'x-admin-token': 'test-admin-token' };
  const corrected = {
    make: 'Honda', model: 'Civic', year: 2021, price: 84000, mileage: 43500,
    owners: 1, city: 'נתניה', description: 'רכב שמור עם טיפולים מתועדים וללא תאונות לפי הצהרת המוכר',
    phone: '0501234567',
    disclosure: { accident_history: 'none', service_history: 'documented', test_until: '2027-05-31', known_faults: 'אין פגמים ידועים לפי הצהרת המוכר' }
  };
  let replacementId;
  try {
    let review = await fetch(`${base}/api/admin/listings/${listingId}/review`, {
      method: 'POST', headers: adminHeaders,
      body: JSON.stringify({ decision: 'request_changes', reason: 'נא להוסיף פירוט טיפולים ולהבהיר את הצהרת התאונות.' })
    });
    assert.equal(review.status, 200);
    assert.equal((await review.json()).status, 'needs_changes');

    let notifications = await (await fetch(`${base}/api/me/notifications`, { headers: sellerHeaders })).json();
    let notice = notifications.items.find(item => item.listing_id === listingId);
    assert.ok(notice, 'seller receives the correction request');
    assert.equal(notice.listing_status, 'needs_changes');
    assert.equal(notice.title, 'נדרשים תיקונים במודעה');
    assert.match(notice.message, /פירוט טיפולים/);

    const markedRead = await fetch(`${base}/api/me/notifications/${notice.id}/read`, { method: 'POST', headers: sellerHeaders });
    assert.equal(markedRead.status, 200);
    notifications = await (await fetch(`${base}/api/me/notifications`, { headers: sellerHeaders })).json();
    assert.ok(notifications.items.find(item => item.id === notice.id).read_at);

    const resubmitted = await fetch(`${base}/api/me/listings/${listingId}`, {
      method: 'PUT', headers: sellerHeaders, body: JSON.stringify(corrected)
    });
    assert.equal(resubmitted.status, 200);
    assert.equal((await resubmitted.json()).status, 'pending_review');
    assert.equal(db.prepare('SELECT correction_reason FROM listings WHERE id=?').get(listingId).correction_reason, '');

    review = await fetch(`${base}/api/admin/listings/${listingId}/review`, {
      method: 'POST', headers: adminHeaders,
      body: JSON.stringify({ decision: 'reject', reason: 'לא ניתן לאשר את המודעה במתכונתה הנוכחית.' })
    });
    assert.equal(review.status, 200);
    assert.equal((await review.json()).status, 'rejected');

    notifications = await (await fetch(`${base}/api/me/notifications`, { headers: sellerHeaders })).json();
    notice = notifications.items.find(item => item.listing_id === listingId && item.title === 'המודעה נדחתה');
    assert.ok(notice, 'seller receives the rejection notice');
    assert.equal(notice.listing_status, 'rejected');

    const forbiddenEdit = await fetch(`${base}/api/me/listings/${listingId}`, {
      method: 'PUT', headers: sellerHeaders, body: JSON.stringify(corrected)
    });
    assert.equal(forbiddenEdit.status, 404, 'a rejected listing cannot be edited or silently resubmitted');

    const replacement = await fetch(`${base}/api/listings`, {
      method: 'POST', headers: sellerHeaders, body: JSON.stringify(corrected)
    });
    assert.equal(replacement.status, 201);
    const created = await replacement.json();
    replacementId = created.id;
    assert.equal(created.status, 'pending_review');
    assert.notEqual(replacementId, listingId, 'rejection recovery creates a distinct new listing');
    assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(replacementId).status, 'pending_review');

    const sellerInventory = await (await fetch(`${base}/api/me/listings`, { headers: sellerHeaders })).json();
    assert.equal(sellerInventory.stats.rejected, 1);
    assert.equal(sellerInventory.stats.pending_review, 1);
    assert.ok(sellerInventory.items.some(item => item.id === listingId && item.status === 'rejected'));
    assert.ok(sellerInventory.items.some(item => item.id === replacementId && item.status === 'pending_review'));
  } finally {
    db.prepare('DELETE FROM listings WHERE id IN (?,?)').run(listingId, replacementId || '');
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM users WHERE id=?').run(userId);
  }
});


test('new seller listing with photos stays private until review approval, then becomes public with its photo', async () => {
  const userId = randomUUID(), now = new Date().toISOString();
  const token = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
    .run(userId, 'Publishing Journey Seller', `publishing-journey-${userId}@example.test`, '0501234567', 'test-only', now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(tokenHash, userId, new Date(Date.now() + 86400000).toISOString(), now);
  const sellerHeaders = { cookie: `am_session=${token}`, 'content-type': 'application/json' };
  const adminHeaders = { 'content-type': 'application/json', 'x-admin-token': 'test-admin-token' };
  const payload = {
    make: 'Toyota', model: 'Corolla', year: 2022, price: 99000, mileage: 24000,
    owners: 1, city: 'חיפה', description: 'רכב שמור עם תיעוד טיפולים מלא',
    phone: '0501234567',
    disclosure: { accident_history: 'none', service_history: 'full', test_until: '2027-06-30', known_faults: 'שריטה קלה בדלת' }
  };
  let listingId, imageId;
  try {
    const createdResponse = await fetch(`${base}/api/listings`, {
      method: 'POST', headers: sellerHeaders, body: JSON.stringify(payload)
    });
    assert.equal(createdResponse.status, 201);
    const created = await createdResponse.json();
    listingId = created.id;
    assert.equal(created.status, 'pending_review');

    const beforeReview = await fetch(`${base}/api/listings?q=Corolla`);
    assert.equal((await beforeReview.json()).items.some(item => item.id === listingId), false,
      'a newly submitted listing is not visible in public search');

    const png = Buffer.alloc(128);
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(png);
    const photoResponse = await fetch(`${base}/api/me/listings/${listingId}/images`, {
      method: 'POST', headers: { cookie: `am_session=${token}`, 'content-type': 'application/octet-stream' }, body: png
    });
    assert.equal(photoResponse.status, 201);
    const photo = await photoResponse.json();
    imageId = photo.id;
    assert.equal(photo.status, 'pending_review');

    const privatePreview = await fetch(`${base}/media/${imageId}`, {
      headers: { cookie: `am_session=${token}` }
    });
    assert.equal(privatePreview.status, 200, 'the seller can preview their pending-review photo');
    assert.equal(privatePreview.headers.get('cache-control'), 'private, no-store');
    assert.equal((await fetch(`${base}/media/${imageId}`)).status, 404,
      'the pending-review photo is not publicly accessible');

    const approval = await fetch(`${base}/api/admin/listings/${listingId}/review`, {
      method: 'POST', headers: adminHeaders, body: JSON.stringify({ decision: 'publish' })
    });
    assert.equal(approval.status, 200);
    assert.equal((await approval.json()).status, 'published');

    const publicResults = await (await fetch(`${base}/api/listings?q=Corolla`)).json();
    const publicListing = publicResults.items.find(item => item.id === listingId);
    assert.ok(publicListing, 'the approved listing appears in public search');
    assert.equal(publicListing.image_count, 1);

    const publicPhoto = await fetch(`${base}/media/${imageId}`);
    assert.equal(publicPhoto.status, 200, 'the listing photo becomes public only after approval');
    assert.equal(publicPhoto.headers.get('cache-control'), 'public, max-age=3600');
    assert.equal(publicPhoto.headers.get('content-type'), 'image/png');

    const notifications = await (await fetch(`${base}/api/me/notifications`, {
      headers: { cookie: `am_session=${token}` }
    })).json();
    const publishedNotice = notifications.items.find(item => item.listing_id === listingId && item.title === 'המודעה אושרה ופורסמה');
    assert.ok(publishedNotice, 'the seller receives confirmation after publication');
    assert.equal(publishedNotice.listing_status, 'published');

    const inventory = await (await fetch(`${base}/api/me/listings`, {
      headers: { cookie: `am_session=${token}` }
    })).json();
    const ownListing = inventory.items.find(item => item.id === listingId);
    assert.equal(ownListing.status, 'published');
    assert.equal(ownListing.images.length, 1);
    assert.equal(ownListing.images[0].id, imageId);
  } finally {
    if (listingId) db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM users WHERE id=?').run(userId);
  }
});
