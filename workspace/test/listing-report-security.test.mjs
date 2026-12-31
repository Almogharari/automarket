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
  temp = await mkdtemp(join(tmpdir(), 'automarket-report-security-'));
  process.env.NODE_ENV = 'test';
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

function createUser(id, name) {
  const now = new Date().toISOString();
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
    .run(id, name, `${id}@example.test`, '0501234567', 'test-only', now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(digest(token), id, new Date(Date.now() + 86400000).toISOString(), now);
  return { id, headers: { cookie: `am_session=${token}`, 'content-type': 'application/json' } };
}

test('listing report endpoint rejects invalid, private and duplicate reports without extra writes', async () => {
  const buyer = createUser(randomUUID(), 'Report Security Buyer');
  const seller = createUser(randomUUID(), 'Report Security Seller');
  const publishedId = randomUUID();
  const ownListingId = randomUUID();
  const pendingId = randomUUID();
  const now = new Date().toISOString();
  const insertListing = (id, owner, status) => db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?, ?,?)')
    .run(id, 'Toyota', 'Corolla', 2022, 99000, 24000, 1, 'חיפה', 'מודעת בדיקה', '0501234567', status, now, owner.id);
  insertListing(publishedId, seller, 'published');
  insertListing(ownListingId, buyer, 'published');
  insertListing(pendingId, seller, 'pending_review');

  const submit = (headers, listingId, reason = 'פרטים שגויים', message = '') => fetch(base + '/api/listings/report', {
    method: 'POST',
    headers,
    body: JSON.stringify({ listing_id: listingId, reason, message })
  });
  const anonymousHeaders = { 'content-type': 'application/json' };

  try {
    assert.equal((await submit(anonymousHeaders, publishedId)).status, 401, 'anonymous visitors cannot create reports');
    assert.equal((await submit(buyer.headers, publishedId, 'not-an-allowed-reason')).status, 400, 'unsupported reason values are rejected');
    assert.equal((await submit(buyer.headers, ownListingId)).status, 404, 'a buyer cannot report their own listing');
    assert.equal((await submit(buyer.headers, pendingId)).status, 404, 'unpublished listings cannot be reported');

    const longMessage = 'א'.repeat(1200);
    const created = await submit(buyer.headers, publishedId, 'פרטים שגויים', longMessage);
    assert.equal(created.status, 201, 'a valid report for a published third-party listing is accepted');
    const createdBody = await created.json();
    const stored = db.prepare('SELECT id,reason,message,status FROM listing_reports WHERE id=?').get(createdBody.id);
    assert.equal(stored.reason, 'פרטים שגויים');
    assert.equal(stored.message.length, 1000, 'optional report details are capped at 1,000 characters');
    assert.equal(stored.status, 'open');

    const duplicate = await submit(buyer.headers, publishedId);
    assert.equal(duplicate.status, 409, 'the same account cannot report the same listing twice');
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_reports WHERE listing_id=? AND user_id=?').get(publishedId, buyer.id).n, 1,
      'rejected attempts do not create additional report rows');
  } finally {
    db.prepare('DELETE FROM listing_reports WHERE user_id IN (?,?) OR listing_id IN (?,?,?)')
      .run(buyer.id, seller.id, publishedId, ownListingId, pendingId);
    db.prepare('DELETE FROM listings WHERE id IN (?,?,?)').run(publishedId, ownListingId, pendingId);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?)').run(buyer.id, seller.id);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(buyer.id, seller.id);
  }
});
