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
  temp = await mkdtemp(join(tmpdir(), 'automarket-inquiry-auth-'));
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

function createUser(id, name) {
  const now = new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
    .run(id, name, `${id}@example.test`, '0501234567', 'test-only', now, 'business', 'basic');
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(digest(token), id, new Date(Date.now() + 86400000).toISOString(), now);
  return { id, headers: { cookie: `am_session=${token}`, 'content-type': 'application/json' } };
}

function createListing(id, sellerId) {
  const now = new Date().toISOString();
  db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, 'Toyota', 'Corolla', 2022, 99000, 24000, 1, 'חיפה', 'רכב שמור', '0501234567', 'published', now, sellerId);
}

function createInquiry(id, listingId) {
  db.prepare('INSERT INTO inquiries(id,listing_id,name,phone,message,created_at) VALUES(?,?,?,?,?,?)')
    .run(id, listingId, 'Buyer', '0507654321', 'Interested in the vehicle', new Date().toISOString());
}

test('seller inquiry APIs enforce tenant boundaries, assignment visibility and atomic bulk updates', async () => {
  const ownerA = createUser(randomUUID(), 'Business A');
  const ownerB = createUser(randomUUID(), 'Business B');
  const adminA = createUser(randomUUID(), 'Business A Admin');
  const salesA = createUser(randomUUID(), 'Business A Sales');
  const now = new Date().toISOString();
  const listingA = randomUUID(), listingB = randomUUID();
  const inquiryA = randomUUID(), inquiryB = randomUUID();
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(ownerA.id, adminA.id, 'admin', now);
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(ownerA.id, salesA.id, 'sales', now);
  createListing(listingA, ownerA.id);
  createListing(listingB, ownerB.id);
  createInquiry(inquiryA, listingA);
  createInquiry(inquiryB, listingB);
  try {
    let response = await fetch(base + '/api/me/inquiries', { headers: ownerA.headers });
    assert.equal(response.status, 200);
    let items = (await response.json()).items;
    assert.ok(items.some(item => item.id === inquiryA));
    assert.ok(!items.some(item => item.id === inquiryB));

    response = await fetch(base + '/api/me/inquiries', { headers: salesA.headers });
    assert.equal(response.status, 200);
    items = (await response.json()).items;
    assert.equal(items.length, 0, 'sales member sees only assigned inquiries');

    db.prepare('INSERT INTO inquiry_assignments(inquiry_id,owner_id,assignee_id,assigned_by,assigned_at) VALUES(?,?,?,?,?)')
      .run(inquiryA, ownerA.id, salesA.id, ownerA.id, now);
    response = await fetch(base + '/api/me/inquiries', { headers: salesA.headers });
    assert.equal(response.status, 200);
    items = (await response.json()).items;
    assert.deepEqual(items.map(item => item.id), [inquiryA]);

    response = await fetch(base + '/api/me/inquiries/bulk-assign', {
      method: 'POST', headers: adminA.headers,
      body: JSON.stringify({ ids: [inquiryA, inquiryB], assignee_id: salesA.id })
    });
    assert.equal(response.status, 404, 'mixed-tenant bulk assignment is rejected');
    assert.equal(db.prepare('SELECT assignee_id FROM inquiry_assignments WHERE inquiry_id=?').get(inquiryA).assignee_id, salesA.id,
      'rejected assignment does not change the owned inquiry');
    assert.equal(db.prepare('SELECT 1 FROM inquiry_assignments WHERE inquiry_id=?').get(inquiryB), undefined);

    response = await fetch(base + '/api/me/inquiries/bulk-update', {
      method: 'POST', headers: adminA.headers,
      body: JSON.stringify({ ids: [inquiryA, inquiryB], status: 'closed', priority: 'high' })
    });
    assert.equal(response.status, 404, 'mixed-tenant bulk update is rejected');
    const owned = db.prepare('SELECT seller_status,seller_priority FROM inquiries WHERE id=?').get(inquiryA);
    assert.equal(owned.seller_status, 'new');
    assert.equal(owned.seller_priority, 'normal');
    const foreign = db.prepare('SELECT seller_status,seller_priority FROM inquiries WHERE id=?').get(inquiryB);
    assert.equal(foreign.seller_status, 'new');
    assert.equal(foreign.seller_priority, 'normal');

    response = await fetch(base + '/api/me/inquiries/bulk-update', {
      method: 'POST', headers: salesA.headers,
      body: JSON.stringify({ ids: [inquiryA], status: 'closed' })
    });
    assert.equal(response.status, 403, 'sales role cannot bulk update inquiries');

    response = await fetch(base + '/api/me/inquiries/bulk-assign', {
      method: 'POST', headers: adminA.headers,
      body: JSON.stringify({ ids: [inquiryA, 17], assignee_id: null })
    });
    assert.equal(response.status, 400, 'malformed mixed IDs reject the entire bulk assignment');
    assert.equal(db.prepare('SELECT assignee_id FROM inquiry_assignments WHERE inquiry_id=?').get(inquiryA).assignee_id, salesA.id,
      'malformed bulk assignment does not remove the existing assignment');

    response = await fetch(base + '/api/me/inquiries/bulk-update', {
      method: 'POST', headers: adminA.headers,
      body: JSON.stringify({ ids: [inquiryA, null], status: 'closed' })
    });
    assert.equal(response.status, 400, 'malformed mixed IDs reject the entire bulk update');
    const unchanged = db.prepare('SELECT seller_status FROM inquiries WHERE id=?').get(inquiryA);
    assert.equal(unchanged.seller_status, 'new', 'malformed bulk update does not change the valid inquiry');

    for (const invalidDate of ['2026-99-99', '2026-02-31']) {
      response = await fetch(base + '/api/me/inquiries/bulk-update', {
        method: 'POST', headers: adminA.headers,
        body: JSON.stringify({ ids: [inquiryA], follow_up_at: invalidDate })
      });
      assert.equal(response.status, 400, `invalid calendar date ${invalidDate} is rejected as client input`);
      const unchangedDate = db.prepare('SELECT follow_up_at FROM inquiries WHERE id=?').get(inquiryA);
      assert.equal(unchangedDate.follow_up_at, null, 'invalid date does not mutate the inquiry');
    }

    response = await fetch(base + '/api/me/inquiries/export', { headers: salesA.headers });
    assert.equal(response.status, 403, 'sales role cannot export the full business inquiry list');
  } finally {
    db.prepare('DELETE FROM inquiries WHERE id IN (?,?)').run(inquiryA, inquiryB);
    db.prepare('DELETE FROM listings WHERE id IN (?,?)').run(listingA, listingB);
    db.prepare('DELETE FROM seller_team_members WHERE owner_id=? AND user_id IN (?,?)').run(ownerA.id, adminA.id, salesA.id);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?,?,?)').run(ownerA.id, ownerB.id, adminA.id, salesA.id);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?,?)').run(ownerA.id, ownerB.id, adminA.id, salesA.id);
  }
});


test('business owners and their team members cannot create buyer inquiries for their own listings', async () => {
  const owner = createUser(randomUUID(), 'Own Listing Business');
  const admin = createUser(randomUUID(), 'Own Listing Admin');
  const sales = createUser(randomUUID(), 'Own Listing Sales');
  const listingId = randomUUID();
  const now = new Date().toISOString();
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)')
    .run(owner.id, admin.id, 'admin', now);
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)')
    .run(owner.id, sales.id, 'sales', now);
  createListing(listingId, owner.id);
  try {
    for (const actor of [owner, admin, sales]) {
      const response = await fetch(base + '/api/inquiries', {
        method: 'POST', headers: actor.headers,
        body: JSON.stringify({ listing_id: listingId, message: 'I would like to know more about this vehicle.' })
      });
      assert.equal(response.status, 400, 'all accounts belonging to the seller tenant are treated as the listing owner');
      assert.equal((await response.json()).error, 'invalid_inquiry');
    }
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM inquiries WHERE listing_id=?').get(listingId).n, 0,
      'no self-generated lead is persisted for the business');
  } finally {
    db.prepare('DELETE FROM inquiries WHERE listing_id=?').run(listingId);
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM seller_team_members WHERE owner_id=? AND user_id IN (?,?)').run(owner.id, admin.id, sales.id);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?,?)').run(owner.id, admin.id, sales.id);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?)').run(owner.id, admin.id, sales.id);
  }
});


test('business admin inquiry metrics include the owning business top listings', async () => {
  const owner = createUser(randomUUID(), 'Metrics Business');
  const admin = createUser(randomUUID(), 'Metrics Admin');
  const listingId = randomUUID(), inquiryId = randomUUID(), now = new Date().toISOString();
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(owner.id, admin.id, 'admin', now);
  createListing(listingId, owner.id); createInquiry(inquiryId, listingId);
  try {
    const response = await fetch(base + '/api/me/inquiries/metrics?range=all', { headers: admin.headers });
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.total, 1); assert.equal(data.top_listings.length, 1);
    assert.equal(data.top_listings[0].id, listingId); assert.equal(data.top_listings[0].inquiries, 1);
  } finally {
    db.prepare('DELETE FROM inquiries WHERE id=?').run(inquiryId); db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM seller_team_members WHERE owner_id=? AND user_id=?').run(owner.id, admin.id);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?)').run(owner.id, admin.id);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(owner.id, admin.id);
  }
});

test('buyer sent inquiries and seller inquiry mutations are isolated by account and tenant', async () => {
  const sellerA = createUser(randomUUID(), 'Seller A');
  const sellerB = createUser(randomUUID(), 'Seller B');
  const buyerA = createUser(randomUUID(), 'Buyer A');
  const buyerB = createUser(randomUUID(), 'Buyer B');
  const listingA = randomUUID(), listingB = randomUUID();
  const inquiryA = randomUUID(), inquiryB = randomUUID();
  const notificationA = randomUUID(), notificationB = randomUUID();
  const now = new Date().toISOString();
  createListing(listingA, sellerA.id);
  createListing(listingB, sellerB.id);
  db.prepare('INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,buyer_id) VALUES(?,?,?,?,?,?,?)')
    .run(inquiryA, listingA, 'Buyer A', '0507654321', 'A inquiry', now, buyerA.id);
  db.prepare('INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,buyer_id) VALUES(?,?,?,?,?,?,?)')
    .run(inquiryB, listingB, 'Buyer B', '0507654321', 'B inquiry', now, buyerB.id);
  db.prepare('INSERT INTO notifications(id,user_id,listing_id,inquiry_id,type,title,message,created_at) VALUES(?,?,?,?,?,?,?,?)')
    .run(notificationA, buyerA.id, listingA, inquiryA, 'inquiry_update', 'A notice', 'A private notice', now);
  db.prepare('INSERT INTO notifications(id,user_id,listing_id,inquiry_id,type,title,message,created_at) VALUES(?,?,?,?,?,?,?,?)')
    .run(notificationB, buyerB.id, listingB, inquiryB, 'inquiry_update', 'B notice', 'B private notice', now);
  try {
    let response = await fetch(base + '/api/me/sent-inquiries', { headers: buyerA.headers });
    assert.equal(response.status, 200);
    let payload = await response.json();
    assert.deepEqual(payload.items.map(item => item.id), [inquiryA],
      'buyer sees only inquiries created by their own account');

    response = await fetch(base + '/api/me/sent-inquiries', { headers: buyerB.headers });
    assert.equal(response.status, 200);
    payload = await response.json();
    assert.deepEqual(payload.items.map(item => item.id), [inquiryB],
      'a second buyer cannot read the first buyer inquiry');

    response = await fetch(base + '/api/me/sent-inquiries');
    assert.equal(response.status, 401, 'anonymous buyer history is denied');

    response = await fetch(base + '/api/me/inquiries/' + inquiryB, {
      method: 'PATCH', headers: sellerA.headers,
      body: JSON.stringify({ status: 'closed', note: 'unauthorized attempt' })
    });
    assert.equal(response.status, 404, 'seller cannot mutate another business inquiry by guessing its ID');
    const foreignInquiry = db.prepare('SELECT seller_status,seller_note FROM inquiries WHERE id=?').get(inquiryB);
    assert.equal(foreignInquiry.seller_status, 'new');
    assert.equal(foreignInquiry.seller_note, '');

    response = await fetch(base + '/api/me/notifications', { headers: buyerA.headers });
    assert.equal(response.status, 200);
    payload = await response.json();
    assert.deepEqual(payload.items.map(item => item.id), [notificationA],
      'notification feed is scoped to the authenticated buyer');

    response = await fetch(base + '/api/me/notifications/' + notificationB + '/read', {
      method: 'POST', headers: buyerA.headers
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).updated, 0,
      'buyer cannot mark another account notification as read');
    assert.equal(db.prepare('SELECT read_at FROM notifications WHERE id=?').get(notificationB).read_at, null,
      'foreign notification remains unread');

    response = await fetch(base + '/api/me/notifications/' + notificationA + '/read', {
      method: 'POST', headers: buyerA.headers
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).updated, 1, 'owner can mark their own notification as read');
  } finally {
    db.prepare('DELETE FROM notifications WHERE id IN (?,?)').run(notificationA, notificationB);
    db.prepare('DELETE FROM inquiries WHERE id IN (?,?)').run(inquiryA, inquiryB);
    db.prepare('DELETE FROM listings WHERE id IN (?,?)').run(listingA, listingB);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?,?,?)').run(sellerA.id, sellerB.id, buyerA.id, buyerB.id);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?,?)').run(sellerA.id, sellerB.id, buyerA.id, buyerB.id);
  }
});


test('buyer inquiry rate limit is scoped per account and does not persist blocked requests', async () => {
  const buyerA = createUser(randomUUID(), 'Inquiry Rate Buyer A');
  const buyerB = createUser(randomUUID(), 'Inquiry Rate Buyer B');
  const seller = createUser(randomUUID(), 'Inquiry Rate Seller');
  const listingIds = Array.from({ length: 16 }, () => randomUUID());
  const now = new Date().toISOString();
  for (const id of listingIds) createListing(id, seller.id);

  const submit = (buyer, listingId, index) => fetch(base + '/api/inquiries', {
    method: 'POST',
    headers: buyer.headers,
    body: JSON.stringify({ listing_id: listingId, message: `Please send more details about this vehicle, request ${index}.` })
  });

  try {
    for (let index = 0; index < 15; index++) {
      const response = await submit(buyerA, listingIds[index], index);
      assert.equal(response.status, 201, `buyer A inquiry ${index + 1} is accepted`);
    }

    const blocked = await submit(buyerA, listingIds[15], 15);
    assert.equal(blocked.status, 429);
    assert.equal((await blocked.json()).error, 'rate_limited');
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM inquiries WHERE buyer_id=?').get(buyerA.id).n, 15,
      'the rate-limited request is not persisted');

    const independent = await submit(buyerB, listingIds[15], 15);
    assert.equal(independent.status, 201, 'another buyer retains an independent rate-limit allowance');
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM inquiries WHERE buyer_id=?').get(buyerB.id).n, 1);
  } finally {
    db.prepare('DELETE FROM inquiries WHERE listing_id IN (' + listingIds.map(() => '?').join(',') + ')').run(...listingIds);
    db.prepare('DELETE FROM listings WHERE id IN (' + listingIds.map(() => '?').join(',') + ')').run(...listingIds);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?,?)').run(buyerA.id, buyerB.id, seller.id);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?)').run(buyerA.id, buyerB.id, seller.id);
  }
});

test('buyers can inquire only on currently published listings', async () => {
  const buyer = createUser(randomUUID(), 'Listing Status Buyer');
  const seller = createUser(randomUUID(), 'Listing Status Seller');
  const statuses = ['pending_review', 'needs_changes', 'paused', 'sold', 'deleted'];
  const listingIds = statuses.map(() => randomUUID());
  const publishedId = randomUUID();
  for (const id of [...listingIds, publishedId]) createListing(id, seller.id);
  statuses.forEach((status, index) => db.prepare('UPDATE listings SET status=? WHERE id=?').run(status, listingIds[index]));
  const payload = { message: 'שלום, האם הרכב עדיין זמין?' };
  try {
    for (let index = 0; index < statuses.length; index++) {
      const response = await fetch(base + '/api/inquiries', {
        method: 'POST',
        headers: buyer.headers,
        body: JSON.stringify({ ...payload, listing_id: listingIds[index] })
      });
      assert.equal(response.status, 400, `${statuses[index]} listings cannot receive buyer inquiries`);
      assert.equal((await response.json()).error, 'invalid_inquiry');
      assert.equal(db.prepare('SELECT COUNT(*) AS n FROM inquiries WHERE listing_id=?').get(listingIds[index]).n, 0,
        `blocked inquiry for ${statuses[index]} is not persisted`);
    }

    const accepted = await fetch(base + '/api/inquiries', {
      method: 'POST',
      headers: buyer.headers,
      body: JSON.stringify({ ...payload, listing_id: publishedId })
    });
    assert.equal(accepted.status, 201, 'a published listing accepts a valid buyer inquiry');
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM inquiries WHERE listing_id=? AND buyer_id=?').get(publishedId, buyer.id).n, 1);
  } finally {
    db.prepare('DELETE FROM inquiries WHERE listing_id IN (?,?,?,?,?,?)').run(...listingIds, publishedId);
    db.prepare('DELETE FROM listings WHERE id IN (?,?,?,?,?,?)').run(...listingIds, publishedId);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?)').run(buyer.id, seller.id);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(buyer.id, seller.id);
  }
});

test('duplicate buyer inquiry is rejected without duplicate inquiry, activity or seller notification', async () => {
  const buyer = createUser(randomUUID(), 'Duplicate Inquiry Buyer');
  const seller = createUser(randomUUID(), 'Duplicate Inquiry Seller');
  const listingId = randomUUID();
  createListing(listingId, seller.id);
  const payload = {
    listing_id: listingId,
    message: 'שלום, אשמח לקבל פרטים נוספים על הרכב.'
  };
  const submit = () => fetch(base + '/api/inquiries', {
    method: 'POST',
    headers: buyer.headers,
    body: JSON.stringify(payload)
  });

  try {
    const first = await submit();
    assert.equal(first.status, 201, 'the first valid inquiry is accepted');
    const firstBody = await first.json();
    assert.ok(firstBody.id);

    const duplicate = await submit();
    assert.equal(duplicate.status, 409, 'the same buyer cannot submit the same inquiry again within the duplicate window');
    assert.equal((await duplicate.json()).error, 'duplicate_inquiry');

    assert.equal(
      db.prepare('SELECT COUNT(*) AS n FROM inquiries WHERE listing_id=? AND buyer_id=?').get(listingId, buyer.id).n,
      1,
      'only the original inquiry is stored'
    );
    assert.equal(
      db.prepare("SELECT COUNT(*) AS n FROM inquiry_activity WHERE inquiry_id=? AND action='received'").get(firstBody.id).n,
      1,
      'the duplicate does not create another received activity'
    );
    assert.equal(
      db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND inquiry_id=? AND type='inquiry'").get(seller.id, firstBody.id).n,
      1,
      'the seller receives only one notification for the accepted inquiry'
    );
  } finally {
    db.prepare('DELETE FROM notifications WHERE listing_id=?').run(listingId);
    db.prepare('DELETE FROM inquiry_activity WHERE inquiry_id IN (SELECT id FROM inquiries WHERE listing_id=?)').run(listingId);
    db.prepare('DELETE FROM inquiries WHERE listing_id=?').run(listingId);
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?)').run(buyer.id, seller.id);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(buyer.id, seller.id);
  }
});
