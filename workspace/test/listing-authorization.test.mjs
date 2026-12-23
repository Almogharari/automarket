import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { randomBytes, randomUUID, createHash } from 'node:crypto';

let server, db, base, temp;
const tokenHash = value => createHash('sha256').update(value).digest('hex');
const pngBytes = () => { const bytes = Buffer.alloc(128); Buffer.from([137,80,78,71,13,10,26,10]).copy(bytes); return bytes; };
before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-listing-auth-'));
  process.env.NODE_ENV = 'test'; process.env.ADMIN_TOKEN = 'test-admin-token';
  process.env.AUTOMARKET_DB = join(temp, 'test.sqlite'); process.env.AUTOMARKET_UPLOAD_DIR = join(temp, 'uploads');
  const mod = await import('../server.mjs'); server = mod.server; db = mod.db;
  server.listen(0, '127.0.0.1'); await once(server, 'listening'); base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
  if (temp) await rm(temp, { recursive: true, force: true });
});

function createUser(id, name, sellerType = 'private', plan = '') {
  const now = new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
    .run(id, name, `${id}@example.test`, '0501234567', 'test-only', now, sellerType, plan);
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(tokenHash(token), id, new Date(Date.now() + 86400000).toISOString(), now);
  return { token, headers: { cookie: `am_session=${token}`, 'content-type': 'application/json' } };
}
function createListing(id, ownerId, status = 'published') {
  const now = new Date().toISOString();
  db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, 'Toyota', 'Corolla', 2022, 99000, 24000, 1, 'חיפה', 'רכב שמור עם תיעוד טיפולים מלא', '0501234567', status, now, ownerId);
}

const validEdit = {
  make: 'Toyota', model: 'Corolla', year: 2022, price: 97000, mileage: 25000,
  owners: 1, city: 'חיפה', description: 'רכב שמור עם תיעוד טיפולים מלא', phone: '0501234567',
  disclosure: { accident_history: 'unknown', service_history: 'unknown', test_until: '', known_faults: '' }
};

test('seller listing APIs and private media enforce owner/admin/sales and cross-business boundaries', async () => {
  const ownerA = randomUUID(), ownerB = randomUUID(), adminId = randomUUID(), salesId = randomUUID();
  const listingA = randomUUID(), listingB = randomUUID(), imageA = randomUUID();
  const now = new Date().toISOString();
  const owner = createUser(ownerA, 'Business A', 'business', 'basic');
  const other = createUser(ownerB, 'Business B', 'business', 'basic');
  const admin = createUser(adminId, 'Business A Admin');
  const sales = createUser(salesId, 'Business A Sales');
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(ownerA, adminId, 'admin', now);
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(ownerA, salesId, 'sales', now);
  createListing(listingA, ownerA, 'pending_review');
  createListing(listingB, ownerB, 'published');
  db.prepare('INSERT INTO listing_images(id,listing_id,owner_id,mime,ext,size,created_at,content_hash,sort_order) VALUES(?,?,?,?,?,?,?,?,?)')
    .run(imageA, listingA, ownerA, 'image/png', '.png', 128, now, `auth-${imageA}`, 0);
  await mkdir(join(temp, 'uploads'), { recursive: true });
  await writeFile(join(temp, 'uploads', imageA + '.png'), pngBytes());
  const headers = { owner: owner.headers, other: other.headers, admin: admin.headers, sales: sales.headers };
  const imageUrl = `${base}/media/${imageA}`;
  try {
    let response = await fetch(base + '/api/me/listings', { headers: headers.admin });
    assert.equal(response.status, 200);
    let items = (await response.json()).items;
    assert.ok(items.some(item => item.id === listingA));
    assert.ok(!items.some(item => item.id === listingB));
    assert.equal((await fetch(base + '/api/me/listings', { headers: headers.sales })).status, 403);
    response = await fetch(base + '/api/me/listings', { headers: headers.other });
    assert.equal(response.status, 200);
    items = (await response.json()).items;
    assert.ok(items.some(item => item.id === listingB));
    assert.ok(!items.some(item => item.id === listingA));

    assert.equal((await fetch(imageUrl, { headers: headers.admin })).status, 200, 'business admin can preview tenant-private image');
    assert.equal((await fetch(imageUrl, { headers: headers.sales })).status, 404, 'sales role cannot preview tenant-private image');
    assert.equal((await fetch(imageUrl, { headers: headers.other })).status, 404, 'another business cannot preview tenant-private image');
    assert.equal((await fetch(imageUrl)).status, 404, 'anonymous viewer cannot preview tenant-private image');

    response = await fetch(`${base}/api/me/listings/${listingA}`, { method: 'PUT', headers: headers.admin, body: JSON.stringify(validEdit) });
    assert.equal(response.status, 200, 'business admin can edit own tenant listing');
    assert.equal((await fetch(`${base}/api/me/listings/${listingA}`, { method: 'PUT', headers: headers.other, body: JSON.stringify(validEdit) })).status, 404);
    assert.equal((await fetch(`${base}/api/me/listings/${listingA}`, { method: 'PUT', headers: headers.sales, body: JSON.stringify(validEdit) })).status, 403);

    const uploaded = await fetch(`${base}/api/me/listings/${listingA}/images`, {
      method: 'POST', headers: { cookie: admin.headers.cookie, 'content-type': 'application/octet-stream' }, body: pngBytes()
    });
    assert.equal(uploaded.status, 201, 'business admin can add a photo to own listing');
    const uploadedId = (await uploaded.json()).id;
    assert.equal((await fetch(`${base}/api/me/listings/${listingA}/images`, { method: 'POST', headers: { cookie: sales.headers.cookie, 'content-type': 'application/octet-stream' }, body: pngBytes() })).status, 403);
    assert.equal((await fetch(`${base}/api/me/listings/${listingA}/images`, { method: 'POST', headers: { cookie: other.headers.cookie, 'content-type': 'application/octet-stream' }, body: pngBytes() })).status, 404);

    response = await fetch(`${base}/api/me/listings/${listingA}/images/order`, { method: 'PUT', headers: headers.admin, body: JSON.stringify({ image_ids: [uploadedId, imageA] }) });
    assert.equal(response.status, 200);
    assert.equal((await fetch(`${base}/api/me/listings/${listingA}/images/order`, { method: 'PUT', headers: headers.sales, body: JSON.stringify({ image_ids: [imageA, uploadedId] }) })).status, 403);
    assert.equal((await fetch(`${base}/api/me/listings/${listingA}/images/order`, { method: 'PUT', headers: headers.other, body: JSON.stringify({ image_ids: [imageA, uploadedId] }) })).status, 404);

    assert.equal((await fetch(`${base}/api/me/images/${imageA}`, { method: 'DELETE', headers: headers.sales })).status, 403);
    assert.equal((await fetch(`${base}/api/me/images/${imageA}`, { method: 'DELETE', headers: headers.other })).status, 404);
    assert.equal((await fetch(`${base}/api/me/images/${imageA}`, { method: 'DELETE', headers: headers.admin })).status, 200);

    assert.equal((await fetch(`${base}/api/me/listings/${listingB}/status`, { method: 'PATCH', headers: headers.admin, body: JSON.stringify({ action: 'pause' }) })).status, 404, 'business admin cannot change another tenant listing status');
    assert.equal((await fetch(`${base}/api/me/listings/bulk-status`, { method: 'POST', headers: headers.admin, body: JSON.stringify({ ids: [listingB], action: 'pause' }) })).status, 404, 'bulk status cannot cross business boundary');
    assert.equal((await fetch(`${base}/api/me/listings/bulk-price`, { method: 'POST', headers: headers.admin, body: JSON.stringify({ ids: [listingB], mode: 'set', amount: 95000 }) })).status, 404, 'bulk price cannot cross business boundary');
    assert.equal((await fetch(`${base}/api/me/listings/${listingA}/status`, { method: 'PATCH', headers: headers.sales, body: JSON.stringify({ action: 'pause' }) })).status, 403, 'sales role cannot change listing status');
    assert.equal((await fetch(`${base}/api/me/listings/${listingB}`, { method: 'DELETE', headers: headers.admin })).status, 404, 'business admin cannot delete another tenant listing');
    assert.equal((await fetch(`${base}/api/me/listings/${listingA}`, { method: 'DELETE', headers: headers.admin })).status, 200, 'business admin can delete own tenant listing');
    assert.equal((await fetch(`${base}/api/me/listings/${listingA}/images/order`, { method: 'PUT', headers: headers.admin, body: JSON.stringify({ image_ids: [uploadedId] }) })).status, 404, 'deleted listing cannot be modified');
    assert.equal((await fetch(`${base}/media/${uploadedId}`, { headers: headers.admin })).status, 404, 'deleted listing media is inaccessible even to its business admin');
  } finally {
    db.prepare('DELETE FROM listings WHERE id IN (?,?)').run(listingA, listingB);
    db.prepare('DELETE FROM seller_team_members WHERE user_id IN (?,?)').run(adminId, salesId);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?,?,?)').run(ownerA, ownerB, adminId, salesId);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?,?)').run(ownerA, ownerB, adminId, salesId);
  }
});

test('listing quotas are calculated independently per seller tenant', async () => {
  const ownerA = randomUUID(), ownerB = randomUUID();
  const a = createUser(ownerA, 'Quota Business A', 'business', 'basic');
  const b = createUser(ownerB, 'Quota Private B', 'private', '');
  const ids = Array.from({ length: 15 }, () => randomUUID());
  let createdForB = null;
  const newListing = { make: 'Kia', model: 'Niro', year: 2023, price: 110000, mileage: 18000, owners: 1, city: 'חיפה', description: 'רכב שמור עם תיעוד טיפולים מלא', phone: '0501234567' };
  try {
    for (const id of ids) createListing(id, ownerA, 'pending_review');
    const usageA = await fetch(base + '/api/me/plan', { headers: a.headers });
    assert.equal(usageA.status, 200);
    const aPlan = await usageA.json();
    assert.equal(aPlan.limit, 15);
    assert.equal(aPlan.used, 15);
    assert.equal(aPlan.can_publish, false);
    const usageB = await fetch(base + '/api/me/plan', { headers: b.headers });
    assert.equal(usageB.status, 200);
    const bPlan = await usageB.json();
    assert.equal(bPlan.limit, 5);
    assert.equal(bPlan.used, 0);
    assert.equal(bPlan.can_publish, true);
    const blocked = await fetch(base + '/api/listings', { method: 'POST', headers: a.headers, body: JSON.stringify(newListing) });
    assert.equal(blocked.status, 409, 'business A is blocked at its own 15-listing quota');
    const allowed = await fetch(base + '/api/listings', { method: 'POST', headers: b.headers, body: JSON.stringify(newListing) });
    assert.equal(allowed.status, 201, 'business B can publish within its independent private quota');
    createdForB = (await allowed.json()).id;
    assert.equal(db.prepare('SELECT seller_id FROM listings WHERE id=?').get(createdForB).seller_id, ownerB);
  } finally {
    db.prepare(`DELETE FROM listings WHERE id IN (${ids.map(() => '?').join(',')})`).run(...ids);
    if (createdForB) db.prepare('DELETE FROM listings WHERE id=?').run(createdForB);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?)').run(ownerA, ownerB);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(ownerA, ownerB);
  }
});


test('bulk listing mutations are atomic when a request mixes listings from different businesses', async () => {
  const ownerA = randomUUID(), ownerB = randomUUID(), adminId = randomUUID();
  const ownListing = randomUUID(), foreignListing = randomUUID();
  const now = new Date().toISOString();
  const owner = createUser(ownerA, 'Bulk Business A', 'business', 'basic');
  const other = createUser(ownerB, 'Bulk Business B', 'business', 'basic');
  const admin = createUser(adminId, 'Bulk Business A Admin');
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)')
    .run(ownerA, adminId, 'admin', now);
  createListing(ownListing, ownerA, 'published');
  createListing(foreignListing, ownerB, 'published');
  const beforeHistory = db.prepare('SELECT COUNT(*) AS n FROM listing_price_history WHERE listing_id=?').get(ownListing).n;
  try {
    const priceResponse = await fetch(base + '/api/me/listings/bulk-price', {
      method: 'POST', headers: admin.headers,
      body: JSON.stringify({ ids: [ownListing, foreignListing], mode: 'set', amount: 95000 })
    });
    assert.equal(priceResponse.status, 404);
    assert.equal(db.prepare('SELECT price FROM listings WHERE id=?').get(ownListing).price, 99000,
      'owned listing price remains unchanged when a foreign listing is included');
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_price_history WHERE listing_id=?').get(ownListing).n, beforeHistory,
      'no price-history row is written for a rejected mixed-tenant request');

    const statusResponse = await fetch(base + '/api/me/listings/bulk-status', {
      method: 'POST', headers: admin.headers,
      body: JSON.stringify({ ids: [ownListing, foreignListing], action: 'pause' })
    });
    assert.equal(statusResponse.status, 404);
    assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(ownListing).status, 'published',
      'owned listing remains published when a foreign listing is included');
    assert.equal(db.prepare('SELECT price FROM listings WHERE id=?').get(foreignListing).price, 99000);
    assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(foreignListing).status, 'published');

    const invalidPriceResponse = await fetch(base + '/api/me/listings/bulk-price', {
      method: 'POST', headers: admin.headers,
      body: JSON.stringify({ ids: [ownListing, 17], mode: 'set', amount: 95000 })
    });
    assert.equal(invalidPriceResponse.status, 400, 'malformed IDs reject the entire bulk price request');
    assert.equal(db.prepare('SELECT price FROM listings WHERE id=?').get(ownListing).price, 99000);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_price_history WHERE listing_id=?').get(ownListing).n, beforeHistory);

    const invalidStatusResponse = await fetch(base + '/api/me/listings/bulk-status', {
      method: 'POST', headers: admin.headers,
      body: JSON.stringify({ ids: [ownListing, null], action: 'pause' })
    });
    assert.equal(invalidStatusResponse.status, 400, 'malformed IDs reject the entire bulk status request');
    assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(ownListing).status, 'published');
  } finally {
    db.prepare('DELETE FROM listings WHERE id IN (?,?)').run(ownListing, foreignListing);
    db.prepare('DELETE FROM seller_team_members WHERE owner_id=? AND user_id=?').run(ownerA, adminId);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?,?)').run(ownerA, ownerB, adminId);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?)').run(ownerA, ownerB, adminId);
  }
});


test('photo uploads are rate-limited per business without changing stored images on rejection', async () => {
  const ownerId = randomUUID(), listingId = randomUUID();
  const owner = createUser(ownerId, 'Upload Rate Limit Owner', 'business', 'basic');
  createListing(listingId, ownerId, 'published');
  try {
    let last;
    for (let attempt = 1; attempt <= 31; attempt++) {
      last = await fetch(`${base}/api/me/listings/${listingId}/images`, {
        method: 'POST',
        headers: { cookie: owner.headers.cookie, 'content-type': 'application/octet-stream' },
        body: pngBytes()
      });
      if (attempt === 1) assert.equal(last.status, 201);
      if (attempt > 1 && attempt <= 30) assert.equal(last.status, 409, 'duplicate uploads remain rejected before the rate limit is reached');
    }
    assert.equal(last.status, 429, 'the 31st upload attempt within the window is throttled');
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_images WHERE listing_id=?').get(listingId).n, 1);
  } finally {
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(ownerId);
    db.prepare('DELETE FROM users WHERE id=?').run(ownerId);
  }
});


test('business owners and their team members cannot report their own business listings', async () => {
  const ownerId=randomUUID(),memberId=randomUUID(),buyerId=randomUUID(),listingId=randomUUID(),now=new Date().toISOString();
  const owner=createUser(ownerId,'Report Business Owner','business','basic');
  const member=createUser(memberId,'Report Business Sales');
  const buyer=createUser(buyerId,'Independent Buyer');
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(ownerId,memberId,'sales',now);
  createListing(listingId,ownerId,'published');
  const report=account=>fetch(base+'/api/listings/report',{method:'POST',headers:account.headers,body:JSON.stringify({listing_id:listingId,reason:'פרטים שגויים',message:'בדיקת דיווח'})});
  try{
    const ownerResponse=await report(owner);
    assert.equal(ownerResponse.status,404);
    const memberResponse=await report(member);
    assert.equal(memberResponse.status,404);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_reports WHERE listing_id=?').get(listingId).n,0);
    const buyerResponse=await report(buyer);
    assert.equal(buyerResponse.status,201);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_reports WHERE listing_id=? AND user_id=?').get(listingId,buyerId).n,1);
  }finally{
    db.prepare('DELETE FROM listing_reports WHERE listing_id=?').run(listingId);
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM seller_team_members WHERE owner_id=? AND user_id=?').run(ownerId,memberId);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?,?)').run(ownerId,memberId,buyerId);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?)').run(ownerId,memberId,buyerId);
  }
});

test('business owners and team members cannot favorite their own business listings and see them marked as own', async () => {
  const ownerId = randomUUID(), adminId = randomUUID(), salesId = randomUUID(), buyerId = randomUUID();
  const listingId = randomUUID(), now = new Date().toISOString();
  const owner = createUser(ownerId, 'Favorite Business Owner', 'business', 'basic');
  const admin = createUser(adminId, 'Favorite Business Admin');
  const sales = createUser(salesId, 'Favorite Business Sales');
  const buyer = createUser(buyerId, 'Independent Favorite Buyer');
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(ownerId, adminId, 'admin', now);
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(ownerId, salesId, 'sales', now);
  createListing(listingId, ownerId, 'published');
  try {
    for (const actor of [owner, admin, sales]) {
      const response = await fetch(base + '/api/listings', { headers: actor.headers });
      assert.equal(response.status, 200);
      const ownListing = (await response.json()).items.find(item => item.id === listingId);
      assert.equal(ownListing?.is_own, 1, 'all accounts in the seller tenant see the listing as their own');
      const detail = await fetch(base + `/api/listings/${listingId}`, { headers: actor.headers });
      assert.equal(detail.status, 200);
      assert.equal((await detail.json()).item.is_own, 1,
        'listing detail also identifies all accounts in the seller tenant as owners');

      const favorite = await fetch(base + '/api/me/favorites', {
        method: 'POST', headers: actor.headers,
        body: JSON.stringify({ listing_id: listingId })
      });
      assert.equal(favorite.status, 404, 'seller owner and team members cannot favorite their own business listing');
    }
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM favorites WHERE listing_id=?').get(listingId).n, 0);

    const buyerFavorite = await fetch(base + '/api/me/favorites', {
      method: 'POST', headers: buyer.headers,
      body: JSON.stringify({ listing_id: listingId })
    });
    assert.equal(buyerFavorite.status, 201, 'an independent buyer can favorite the business listing');
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM favorites WHERE listing_id=? AND user_id=?').get(listingId, buyerId).n, 1);

    for (const invalidListingId of [17, '', null, {}, [listingId]]) {
      const invalid = await fetch(base + '/api/me/favorites', {
        method: 'POST', headers: buyer.headers,
        body: JSON.stringify({ listing_id: invalidListingId })
      });
      assert.equal(invalid.status, 400, 'malformed listing IDs are rejected before database access');
    }
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM favorites WHERE listing_id=? AND user_id=?').get(listingId, buyerId).n, 1,
      'malformed favorite requests do not create or alter favorites');
  } finally {
    db.prepare('DELETE FROM favorites WHERE listing_id=?').run(listingId);
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM seller_team_members WHERE owner_id=? AND user_id IN (?,?)').run(ownerId, adminId, salesId);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?,?,?)').run(ownerId, adminId, salesId, buyerId);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?,?)').run(ownerId, adminId, salesId, buyerId);
  }
});
