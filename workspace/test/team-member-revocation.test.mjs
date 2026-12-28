import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { randomBytes, randomUUID, createHash } from 'node:crypto';

let server, db, base, temp;
const digest = value => createHash('sha256').update(value).digest('hex');
const pngBytes = () => { const bytes = Buffer.alloc(128); Buffer.from([137,80,78,71,13,10,26,10]).copy(bytes); return bytes; };

before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-team-revocation-'));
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

function createAccount(id, name, sellerType = 'private', plan = '') {
  const now = new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
    .run(id, name, `${id}@example.test`, '0501234567', 'test-only', now, sellerType, plan);
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(digest(token), id, new Date(Date.now() + 86400000).toISOString(), now);
  return { token, headers: { cookie: `am_session=${token}`, 'content-type': 'application/json' } };
}

test('removing a business team member immediately removes tenant access and releases the seat without disabling their account', async () => {
  const ownerId = randomUUID(), memberId = randomUUID(), listingId = randomUUID(), imageId = randomUUID(), inquiryId = randomUUID();
  const owner = createAccount(ownerId, 'Revocation Business', 'business', 'basic');
  const member = createAccount(memberId, 'Former Business Admin');
  const now = new Date().toISOString();
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)')
    .run(ownerId, memberId, 'admin', now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'pending_review',?,?)")
    .run(listingId, 'Toyota', 'Corolla', 2022, 99000, 24000, 1, 'חיפה', 'רכב שמור עם תיעוד טיפולים מלא', '0501234567', now, ownerId);
  db.prepare('INSERT INTO listing_images(id,listing_id,owner_id,mime,ext,size,created_at,content_hash,sort_order) VALUES(?,?,?,?,?,?,?,?,?)')
    .run(imageId, listingId, ownerId, 'image/png', '.png', 128, now, `revoked-${imageId}`, 0);
  await mkdir(join(temp, 'uploads'), { recursive: true });
  await writeFile(join(temp, 'uploads', imageId + '.png'), pngBytes());
  db.prepare('INSERT INTO inquiries(id,listing_id,name,phone,message,created_at) VALUES(?,?,?,?,?,?)')
    .run(inquiryId, listingId, 'Buyer', '0507654321', 'Interested in the vehicle', now);
  db.prepare('INSERT INTO inquiry_assignments(inquiry_id,owner_id,assignee_id,assigned_by,assigned_at) VALUES(?,?,?,?,?)')
    .run(inquiryId, ownerId, memberId, ownerId, now);

  try {
    const before = await fetch(base + '/api/me/team', { headers: member.headers });
    assert.equal(before.status, 200);
    assert.equal((await before.json()).owner_id, ownerId);

    const removed = await fetch(base + `/api/me/team/members/${memberId}`, {
      method: 'DELETE', headers: owner.headers
    });
    assert.equal(removed.status, 200);
    assert.equal((await removed.json()).removed, true);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM seller_team_members WHERE owner_id=? AND user_id=?').get(ownerId, memberId).n, 0);

    const formerMemberTeam = await fetch(base + '/api/me/team', { headers: member.headers });
    assert.equal(formerMemberTeam.status, 403, 'former member no longer receives the business team context');
    const formerMemberInventory = await fetch(base + '/api/me/listings', { headers: member.headers });
    assert.equal(formerMemberInventory.status, 200);
    assert.equal((await formerMemberInventory.json()).items.some(item => item.id === listingId), false,
      'former member cannot see the business owner inventory');
    assert.equal((await fetch(base + `/media/${imageId}`, { headers: member.headers })).status, 404,
      'former member cannot preview a private business listing photo after removal');
    const formerMemberInbox = await fetch(base + '/api/me/inquiries', { headers: member.headers });
    assert.equal(formerMemberInbox.status, 200);
    assert.equal((await formerMemberInbox.json()).items.some(item => item.id === inquiryId), false,
      'former member cannot see the business inquiry inbox after removal');
    const formerMemberInquiryUpdate = await fetch(base + `/api/me/inquiries/${inquiryId}`, {
      method: 'PATCH', headers: member.headers, body: JSON.stringify({ status: 'closed' })
    });
    assert.equal(formerMemberInquiryUpdate.status, 404,
      'former member cannot update a business inquiry after removal');
    assert.equal(db.prepare('SELECT seller_status FROM inquiries WHERE id=?').get(inquiryId).seller_status, 'new',
      'former-member inquiry mutation leaves the business inquiry unchanged');
    const photoUpload = await fetch(base + `/api/me/listings/${listingId}/images`, {
      method: 'POST', headers: { cookie: member.headers.cookie, 'content-type': 'application/octet-stream' }, body: pngBytes()
    });
    assert.equal(photoUpload.status, 404, 'former member cannot upload photos to the business listing after removal');
    const photoOrder = await fetch(base + `/api/me/listings/${listingId}/images/order`, {
      method: 'PUT', headers: member.headers, body: JSON.stringify({ image_ids: [imageId] })
    });
    assert.equal(photoOrder.status, 404, 'former member cannot reorder business listing photos after removal');
    const photoDelete = await fetch(base + `/api/me/images/${imageId}`, { method: 'DELETE', headers: member.headers });
    assert.equal(photoDelete.status, 404, 'former member cannot delete business listing photos after removal');
    assert.ok(db.prepare('SELECT 1 FROM listing_images WHERE id=?').get(imageId), 'unauthorized photo mutations preserve the business image');

    const editAttempt = await fetch(base + `/api/me/listings/${listingId}`, {
      method: 'PUT', headers: member.headers,
      body: JSON.stringify({
        make: 'Toyota', model: 'Corolla', year: 2022, price: 97000, mileage: 25000,
        owners: 1, city: 'חיפה', description: 'רכב שמור עם תיעוד טיפולים מלא',
        phone: '0501234567',
        disclosure: { accident_history: 'unknown', service_history: 'unknown', test_until: '', known_faults: '' }
      })
    });
    assert.equal(editAttempt.status, 404, 'former member cannot edit a business listing after removal');
    const statusAttempt = await fetch(base + `/api/me/listings/${listingId}/status`, {
      method: 'PATCH', headers: member.headers, body: JSON.stringify({ action: 'pause' })
    });
    assert.equal(statusAttempt.status, 404, 'former member cannot change a business listing status after removal');
    const deleteAttempt = await fetch(base + `/api/me/listings/${listingId}`, {
      method: 'DELETE', headers: member.headers
    });
    assert.equal(deleteAttempt.status, 404, 'former member cannot delete a business listing after removal');
    assert.equal(db.prepare('SELECT status,price FROM listings WHERE id=?').get(listingId).status, 'pending_review',
      'unauthorized former-member mutations leave the private business listing intact');
    assert.equal(db.prepare('SELECT status,price FROM listings WHERE id=?').get(listingId).price, 99000);

    const ownerTeam = await fetch(base + '/api/me/team', { headers: owner.headers });
    assert.equal(ownerTeam.status, 200);
    const teamData = await ownerTeam.json();
    assert.equal(teamData.members.length, 0);
    assert.equal(teamData.seats.member_count, 1, 'owner remains the only occupied seat');
    assert.equal(teamData.seats.used, 1, 'removing a member immediately releases the reserved seat');

    const memberAccount = await fetch(base + '/api/auth/me', { headers: member.headers });
    assert.equal((await memberAccount.json()).user.id, memberId,
      'removal revokes business access but does not delete or disable the member account');
  } finally {
    db.prepare('DELETE FROM inquiries WHERE id=?').run(inquiryId);
    db.prepare('DELETE FROM listing_images WHERE id=?').run(imageId);
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM seller_team_members WHERE owner_id=? OR user_id=?').run(ownerId, memberId);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?)').run(ownerId, memberId);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(ownerId, memberId);
  }
});
