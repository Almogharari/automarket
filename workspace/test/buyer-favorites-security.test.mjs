import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { randomBytes, randomUUID, createHash } from 'node:crypto';

let server, db, base, temp;
const digest = value => createHash('sha256').update(value).digest('hex');

before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-buyer-favorites-'));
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

function createUser(id, name, sellerType = 'private') {
  const now = new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
    .run(id, name, `${id}@example.test`, '0501234567', 'test-only', now, sellerType, sellerType === 'business' ? 'basic' : '');
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(digest(token), id, new Date(Date.now() + 86400000).toISOString(), now);
  return { id, headers: { cookie: `am_session=${token}`, 'content-type': 'application/json' } };
}

function createListing(id, sellerId, status = 'published') {
  db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, 'Toyota', 'Corolla', 2022, 99000, 24000, 1, 'חיפה', 'רכב שמור', '0501234567', status, new Date().toISOString(), sellerId);
}

test('buyer favorites and private notes are isolated by account; seller tenant cannot favorite its own listing', async () => {
  const seller = createUser(randomUUID(), 'Favorite Business', 'business');
  const admin = createUser(randomUUID(), 'Favorite Business Admin');
  const sales = createUser(randomUUID(), 'Favorite Business Sales');
  const buyerA = createUser(randomUUID(), 'Favorite Buyer A');
  const buyerB = createUser(randomUUID(), 'Favorite Buyer B');
  const listingId = randomUUID();
  const now = new Date().toISOString();
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(seller.id, admin.id, 'admin', now);
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(seller.id, sales.id, 'sales', now);
  createListing(listingId, seller.id);
  const favoriteUrl = base + '/api/me/favorites';
  try {
    assert.equal((await fetch(favoriteUrl)).status, 401, 'favorite list requires authentication');

    for (const actor of [seller, admin, sales]) {
      const response = await fetch(favoriteUrl, {
        method: 'POST', headers: actor.headers, body: JSON.stringify({ listing_id: listingId })
      });
      assert.equal(response.status, 404, 'seller owner and team accounts cannot favorite their own tenant listing');
    }
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM favorites WHERE listing_id=?').get(listingId).n, 0);

    // Only currently published listings may be added to a buyer's private favorites.
    for (const status of ['pending_review', 'paused', 'sold']) {
      db.prepare('UPDATE listings SET status=? WHERE id=?').run(status, listingId);
      const unavailable = await fetch(favoriteUrl, {
        method: 'POST', headers: buyerA.headers, body: JSON.stringify({ listing_id: listingId })
      });
      assert.equal(unavailable.status, 404, `buyer cannot favorite a listing in ${status} state`);
    }
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM favorites WHERE listing_id=?').get(listingId).n, 0,
      'unpublished listing states never create favorite rows');
    db.prepare("UPDATE listings SET status='published' WHERE id=?").run(listingId);

    const addA = await fetch(favoriteUrl, {
      method: 'POST', headers: buyerA.headers, body: JSON.stringify({ listing_id: listingId })
    });
    assert.equal(addA.status, 201);
    const addB = await fetch(favoriteUrl, {
      method: 'POST', headers: buyerB.headers, body: JSON.stringify({ listing_id: listingId })
    });
    assert.equal(addB.status, 201);

    const updateA = await fetch(`${favoriteUrl}/${listingId}`, {
      method: 'PATCH', headers: buyerA.headers,
      body: JSON.stringify({ note: 'לבדוק היסטוריית טיפולים', buyer_status: 'visited', target_price: 92000 })
    });
    assert.equal(updateA.status, 200);
    assert.deepEqual(await updateA.json(), {
      ok: true, note: 'לבדוק היסטוריית טיפולים', buyer_status: 'visited',
      next_action_at: null, target_price: 92000
    });

    const listA = await (await fetch(favoriteUrl, { headers: buyerA.headers })).json();
    const listB = await (await fetch(favoriteUrl, { headers: buyerB.headers })).json();
    assert.equal(listA.items.length, 1);
    assert.equal(listA.items[0].note, 'לבדוק היסטוריית טיפולים');
    assert.equal(listA.items[0].target_price, 92000);
    assert.equal(listB.items.length, 1);
    assert.equal(listB.items[0].note, '');
    assert.equal(listB.items[0].buyer_status, 'saved');
    assert.equal(listB.items[0].target_price, null);

    const foreignUpdate = await fetch(`${favoriteUrl}/${listingId}`, {
      method: 'PATCH', headers: buyerB.headers, body: JSON.stringify({ note: 'שינוי זר' })
    });
    assert.equal(foreignUpdate.status, 200, 'each buyer may update only their own favorite row');
    assert.equal(db.prepare('SELECT note FROM favorites WHERE user_id=? AND listing_id=?').get(buyerA.id, listingId).note, 'לבדוק היסטוריית טיפולים');
    assert.equal(db.prepare('SELECT note FROM favorites WHERE user_id=? AND listing_id=?').get(buyerB.id, listingId).note, 'שינוי זר');

    const foreignDelete = await fetch(`${favoriteUrl}/${listingId}`, { method: 'DELETE', headers: buyerB.headers });
    assert.equal(foreignDelete.status, 200);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM favorites WHERE user_id=? AND listing_id=?').get(buyerA.id, listingId).n, 1,
      'deleting another buyer own favorite does not remove the first buyer record');
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM favorites WHERE user_id=? AND listing_id=?').get(buyerB.id, listingId).n, 0);

    const invalidTarget = await fetch(`${favoriteUrl}/${listingId}`, {
      method: 'PATCH', headers: buyerA.headers, body: JSON.stringify({ target_price: 0 })
    });
    assert.equal(invalidTarget.status, 400);
    assert.equal(db.prepare('SELECT target_price FROM favorites WHERE user_id=? AND listing_id=?').get(buyerA.id, listingId).target_price, 92000,
      'invalid buyer target price does not partially mutate the favorite');

    const deleteA = await fetch(`${favoriteUrl}/${listingId}`, { method: 'DELETE', headers: buyerA.headers });
    assert.equal(deleteA.status, 200);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM favorites WHERE listing_id=?').get(listingId).n, 0);
  } finally {
    db.prepare('DELETE FROM favorites WHERE listing_id=? OR user_id IN (?,?,?,?,?)').run(listingId, seller.id, admin.id, sales.id, buyerA.id, buyerB.id);
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM seller_team_members WHERE owner_id=? AND user_id IN (?,?)').run(seller.id, admin.id, sales.id);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?,?,?,?)').run(seller.id, admin.id, sales.id, buyerA.id, buyerB.id);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?,?,?)').run(seller.id, admin.id, sales.id, buyerA.id, buyerB.id);
  }
});
