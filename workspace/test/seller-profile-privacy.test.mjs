import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { randomBytes, randomUUID, createHash } from 'node:crypto';

let server, db, base, temp;
before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-seller-profile-'));
  process.env.NODE_ENV = 'test';
  process.env.ADMIN_TOKEN = 'test-admin-token';
  process.env.AUTOMARKET_DB = join(temp, 'test.sqlite');
  process.env.AUTOMARKET_UPLOAD_DIR = join(temp, 'uploads');
  const mod = await import('../server.mjs');
  server = mod.server;
  db = mod.db;
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
  if (temp) await rm(temp, { recursive: true, force: true });
});

test('public seller profile reveals phone only after explicit opt-in and only shows published listings', async () => {
  const userId = randomUUID();
  const publishedId = randomUUID();
  const pausedId = randomUUID();
  const now = new Date().toISOString();
  const phone = '0507654321';
  const token = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(token).digest('hex');

  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
    .run(userId, 'Profile Privacy Seller', `profile-${userId}@example.test`, phone, 'test-only-password-hash', now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(tokenHash, userId, new Date(Date.now() + 86400000).toISOString(), now);
  const addListing = db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)');
  addListing.run(publishedId, 'Toyota', 'Yaris', 2022, 78000, 25000, 1, 'חיפה', 'מודעה ציבורית', phone, 'published', now, userId);
  addListing.run(pausedId, 'Honda', 'Jazz', 2021, 69000, 33000, 1, 'חיפה', 'מודעה מושהית', phone, 'paused', now, userId);

  const sellerHeaders = { cookie: `am_session=${token}`, 'content-type': 'application/json' };
  const profileUrl = `${base}/api/sellers/${userId}`;
  const ownProfileUrl = `${base}/api/me/seller-profile`;

  try {
    const anonymousManage = await fetch(ownProfileUrl);
    assert.equal(anonymousManage.status, 401, 'profile settings require authentication');

    let response = await fetch(profileUrl);
    assert.equal(response.status, 200);
    let data = await response.json();
    assert.equal(data.seller.phone, null, 'phone is hidden by default when no opt-in record exists');
    assert.equal(data.count, 1, 'only published listings appear in the public storefront');
    assert.deepEqual(data.listings.map(item => item.id), [publishedId]);
    assert.equal(Object.keys(data.seller).some(key => /email|password|token/i.test(key)), false);

    response = await fetch(ownProfileUrl, {
      method: 'PUT',
      headers: sellerHeaders,
      body: JSON.stringify({
        business_name: 'מגרש בדיקה',
        city: 'חיפה',
        website: 'https://seller.example.test',
        about: 'פרופיל מוכר לצורכי בדיקה',
        public_phone: true
      })
    });
    assert.equal(response.status, 200);
    assert.equal(db.prepare('SELECT public_phone FROM seller_profiles WHERE user_id=?').get(userId).public_phone, 1);

    response = await fetch(profileUrl);
    data = await response.json();
    assert.equal(data.seller.phone, phone, 'phone appears only after explicit opt-in');
    assert.equal(data.seller.name, 'מגרש בדיקה');
    assert.equal(data.count, 1);
    assert.equal(Object.keys(data.seller).some(key => /email|password|token/i.test(key)), false);

    response = await fetch(ownProfileUrl, {
      method: 'PUT',
      headers: sellerHeaders,
      body: JSON.stringify({
        business_name: 'מגרש בדיקה',
        city: 'חיפה',
        website: 'https://seller.example.test',
        about: 'פרופיל מוכר לצורכי בדיקה',
        public_phone: false
      })
    });
    assert.equal(response.status, 200);
    assert.equal(db.prepare('SELECT public_phone FROM seller_profiles WHERE user_id=?').get(userId).public_phone, 0);

    response = await fetch(profileUrl);
    data = await response.json();
    assert.equal(data.seller.phone, null, 'phone is hidden immediately after opt-out');
    assert.equal(data.count, 1);
    assert.deepEqual(data.listings.map(item => item.id), [publishedId]);
  } finally {
    db.prepare('DELETE FROM listings WHERE id IN (?,?)').run(publishedId, pausedId);
    db.prepare('DELETE FROM seller_profiles WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM users WHERE id=?').run(userId);
  }
});


test('seller profile rejects malformed or credential-bearing website URLs without saving partial changes', async () => {
  const userId = randomUUID();
  const token = randomBytes(32).toString('base64url');
  const now = new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
    .run(userId, 'Profile URL Seller', `profile-url-${userId}@example.test`, '0507654321', 'test-only', now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(createHash('sha256').update(token).digest('hex'), userId, new Date(Date.now() + 86400000).toISOString(), now);
  const headers = { cookie: `am_session=${token}`, 'content-type': 'application/json' };
  const url = `${base}/api/me/seller-profile`;
  const profile = { business_name: 'פרופיל תקין', city: 'חיפה', about: 'תיאור', public_phone: false };
  try {
    for (const website of ['https://', 'https://?missing-host', 'http://seller.example.test', 'https://user:password@seller.example.test']) {
      const response = await fetch(url, { method: 'PUT', headers, body: JSON.stringify({ ...profile, website }) });
      assert.equal(response.status, 400, `reject unsafe or malformed URL: ${website}`);
      assert.equal((await response.json()).error, 'invalid_website');
      assert.equal(db.prepare('SELECT COUNT(*) AS n FROM seller_profiles WHERE user_id=?').get(userId).n, 0, 'invalid input must not create a partial profile');
    }
    const valid = await fetch(url, { method: 'PUT', headers, body: JSON.stringify({ ...profile, website: 'https://seller.example.test/store' }) });
    assert.equal(valid.status, 200);
    assert.equal(db.prepare('SELECT website FROM seller_profiles WHERE user_id=?').get(userId).website, 'https://seller.example.test/store');
  } finally {
    db.prepare('DELETE FROM seller_profiles WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM users WHERE id=?').run(userId);
  }
});

test('business seller profile requires an operating city and preserves an existing profile on rejection', async () => {
  const userId = randomUUID();
  const token = randomBytes(32).toString('base64url');
  const now = new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
    .run(userId, 'Profile City Seller', `profile-city-${userId}@example.test`, '0507654321', 'test-only', now, 'business', 'basic');
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(createHash('sha256').update(token).digest('hex'), userId, new Date(Date.now() + 86400000).toISOString(), now);
  db.prepare('INSERT INTO seller_profiles(user_id,business_name,about,city,website,public_phone,updated_at) VALUES(?,?,?,?,?,?,?)')
    .run(userId, 'עסק קיים', 'תיאור קיים', 'חיפה', '', 0, now);
  const headers = { cookie: `am_session=${token}`, 'content-type': 'application/json' };
  try {
    const response = await fetch(`${base}/api/me/seller-profile`, {
      method: 'PUT', headers,
      body: JSON.stringify({ business_name: 'שינוי שלא אמור להישמר', city: '', website: '', about: '', public_phone: false })
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, 'city_required');
    const saved = db.prepare('SELECT business_name,city FROM seller_profiles WHERE user_id=?').get(userId);
    assert.equal(saved.business_name, 'עסק קיים');
    assert.equal(saved.city, 'חיפה');
  } finally {
    db.prepare('DELETE FROM seller_profiles WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM users WHERE id=?').run(userId);
  }
});
