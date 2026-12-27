import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';

let server, db, base, temp;
before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-admin-auth-'));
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

test('all administrative read and mutation routes reject missing and invalid admin credentials', async () => {
  const sellerId = randomUUID(), reporterId = randomUUID(), listingId = randomUUID();
  const reportId = randomUUID(), planRequestId = randomUUID(), now = new Date().toISOString();
  for (const [id, name] of [[sellerId, 'Admin test seller'], [reporterId, 'Admin test reporter']]) {
    db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
      .run(id, name, `${id}@example.test`, '0501234567', 'test-only', now);
  }
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'pending_review',?,?)")
    .run(listingId, 'Toyota', 'Corolla', 2022, 99000, 24000, 1, 'חיפה', 'רכב בדיקה', '0501234567', now, sellerId);
  db.prepare("INSERT INTO listing_reports(id,listing_id,user_id,reason,message,status,created_at) VALUES(?,?,?,?,?,'open',?)")
    .run(reportId, listingId, reporterId, 'פרטים שגויים', 'בדיקת הרשאות', now);
  db.prepare("INSERT INTO seller_plan_requests(id,user_id,requested_plan,status,created_at) VALUES(?,?,?,'pending',?)")
    .run(planRequestId, sellerId, 'basic', now);

  const readRoutes = [
    '/api/admin/plan-requests',
    '/api/admin/reports',
    '/api/admin/pending',
    `/api/admin/listings/${listingId}/history`
  ];
  const mutations = [
    ['/api/admin/seller-plan', { user_id: sellerId, plan: 'premium' }],
    [`/api/admin/plan-requests/${planRequestId}`, { decision: 'approve' }],
    [`/api/admin/reports/${reportId}`, { status: 'resolved' }],
    [`/api/admin/listings/${listingId}/review`, { decision: 'publish' }]
  ];
  try {
    for (const path of readRoutes) {
      assert.equal((await fetch(base + path)).status, 401, `missing admin credential rejected for GET ${path}`);
      assert.equal((await fetch(base + path, { headers: { 'x-admin-token': 'invalid-token' } })).status, 401,
        `invalid admin credential rejected for GET ${path}`);
    }
    for (const [path, payload] of mutations) {
      for (const token of ['', 'invalid-token']) {
        const response = await fetch(base + path, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...(token ? { 'x-admin-token': token } : {}) },
          body: JSON.stringify(payload)
        });
        assert.equal(response.status, 401, `admin mutation ${path} rejects ${token ? 'invalid' : 'missing'} credentials`);
      }
    }
    assert.equal(db.prepare('SELECT seller_type,business_plan FROM users WHERE id=?').get(sellerId).seller_type, 'private');
    assert.equal(db.prepare('SELECT status FROM seller_plan_requests WHERE id=?').get(planRequestId).status, 'pending');
    assert.equal(db.prepare('SELECT status FROM listing_reports WHERE id=?').get(reportId).status, 'open');
    assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(listingId).status, 'pending_review');
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_review_history WHERE listing_id=?').get(listingId).n, 0);
  } finally {
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?,?)').run(sellerId, reporterId, secondReporterId);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?)').run(sellerId, reporterId, secondReporterId);
  }
});

test('configured admin credential can access protected review queues', async () => {
  const headers = { 'x-admin-token': 'test-admin-token' };
  assert.equal((await fetch(base + '/api/admin/plan-requests', { headers })).status, 200);
  assert.equal((await fetch(base + '/api/admin/reports', { headers })).status, 200);
  assert.equal((await fetch(base + '/api/admin/pending', { headers })).status, 200);
});


test('admin plan review approves packages atomically, rejects requests without changing seller access, and is one-time', async () => {
  const basicSeller = randomUUID(), rejectedSeller = randomUUID(), now = new Date().toISOString();
  const approvedRequest = randomUUID(), rejectedRequest = randomUUID(), invalidRequest = randomUUID();
  const users = [
    [basicSeller, 'Approval seller', 'private', ''],
    [rejectedSeller, 'Rejected seller', 'business', 'basic']
  ];
  for (const [id, name, sellerType, plan] of users) {
    db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
      .run(id, name, `${id}@example.test`, '0501234567', 'test-only', now, sellerType, plan);
  }
  const addRequest = db.prepare('INSERT INTO seller_plan_requests(id,user_id,requested_plan,status,created_at) VALUES(?,?,? ,\'pending\',?)');
  addRequest.run(approvedRequest, basicSeller, 'premium', now);
  addRequest.run(rejectedRequest, rejectedSeller, 'advanced', now);
  addRequest.run(invalidRequest, basicSeller, 'basic', now);
  const adminHeaders = { 'x-admin-token': 'test-admin-token', 'content-type': 'application/json' };
  try {
    const queueResponse = await fetch(base + '/api/admin/plan-requests', { headers: { 'x-admin-token': 'test-admin-token' } });
    assert.equal(queueResponse.status, 200);
    const queue = await queueResponse.json();
    assert.deepEqual(new Set(queue.items.map(item => item.id)), new Set([approvedRequest, rejectedRequest, invalidRequest]));

    const invalidDecision = await fetch(base + `/api/admin/plan-requests/${approvedRequest}`, {
      method: 'POST', headers: adminHeaders, body: JSON.stringify({ decision: 'upgrade' })
    });
    assert.equal(invalidDecision.status, 400);
    assert.equal(db.prepare('SELECT status FROM seller_plan_requests WHERE id=?').get(approvedRequest).status, 'pending');

    const approved = await fetch(base + `/api/admin/plan-requests/${approvedRequest}`, {
      method: 'POST', headers: adminHeaders, body: JSON.stringify({ decision: 'approve' })
    });
    assert.equal(approved.status, 200);
    const approvedData = await approved.json();
    assert.equal(approvedData.status, 'approved');
    assert.equal(approvedData.usage.plan, 'premium');
    assert.equal(approvedData.usage.limit, 50);
    assert.equal(approvedData.usage.seat_limit, 10);
    const approvedSeller = db.prepare('SELECT seller_type,business_plan FROM users WHERE id=?').get(basicSeller);
    assert.equal(approvedSeller.seller_type, 'business');
    assert.equal(approvedSeller.business_plan, 'premium');
    assert.equal(db.prepare('SELECT status,reviewed_at FROM seller_plan_requests WHERE id=?').get(approvedRequest).status, 'approved');
    assert.ok(db.prepare('SELECT reviewed_at FROM seller_plan_requests WHERE id=?').get(approvedRequest).reviewed_at);

    const duplicateReview = await fetch(base + `/api/admin/plan-requests/${approvedRequest}`, {
      method: 'POST', headers: adminHeaders, body: JSON.stringify({ decision: 'reject' })
    });
    assert.equal(duplicateReview.status, 404, 'a reviewed request cannot be reviewed a second time');
    assert.equal(db.prepare('SELECT status FROM seller_plan_requests WHERE id=?').get(approvedRequest).status, 'approved');

    const rejected = await fetch(base + `/api/admin/plan-requests/${rejectedRequest}`, {
      method: 'POST', headers: adminHeaders, body: JSON.stringify({ decision: 'reject', note: 'נדרשים פרטים נוספים' })
    });
    assert.equal(rejected.status, 200);
    assert.equal((await rejected.json()).status, 'rejected');
    const unchangedSeller = db.prepare('SELECT seller_type,business_plan FROM users WHERE id=?').get(rejectedSeller);
    assert.equal(unchangedSeller.seller_type, 'business', 'rejection preserves seller type');
    assert.equal(unchangedSeller.business_plan, 'basic', 'rejection preserves the existing package');
    const rejectedRow = db.prepare('SELECT status,admin_note,reviewed_at FROM seller_plan_requests WHERE id=?').get(rejectedRequest);
    assert.equal(rejectedRow.status, 'rejected');
    assert.equal(rejectedRow.admin_note, 'נדרשים פרטים נוספים');
    assert.ok(rejectedRow.reviewed_at);

    const missing = await fetch(base + '/api/admin/plan-requests/not-a-real-request', {
      method: 'POST', headers: adminHeaders, body: JSON.stringify({ decision: 'approve' })
    });
    assert.equal(missing.status, 404);
    const afterReviewQueue = await (await fetch(base + '/api/admin/plan-requests', { headers: { 'x-admin-token': 'test-admin-token' } })).json();
    assert.equal(afterReviewQueue.items.some(item => item.id === approvedRequest || item.id === rejectedRequest), false);
  } finally {
    db.prepare('DELETE FROM seller_plan_requests WHERE id IN (?,?,?)').run(approvedRequest, rejectedRequest, invalidRequest);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?)').run(basicSeller, rejectedSeller);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(basicSeller, rejectedSeller);
  }
});

test('admin report resolution and dismissal close only open reports and remove them from the queue', async () => {
  const sellerId = randomUUID(), reporterId = randomUUID(), secondReporterId = randomUUID(), listingId = randomUUID();
  const resolvedId = randomUUID(), dismissedId = randomUUID(), now = new Date().toISOString();
  for (const [id, name] of [[sellerId, 'Report target seller'], [reporterId, 'Report reporter'], [secondReporterId, 'Second report reporter']]) {
    db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
      .run(id, name, `${id}@example.test`, '0501234567', 'test-only', now);
  }
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)")
    .run(listingId, 'Mazda', '3', 2021, 85000, 30000, 1, 'חיפה', 'מודעת בדיקה לדיווח', '0501234567', now, sellerId);
  const addReport = db.prepare("INSERT INTO listing_reports(id,listing_id,user_id,reason,message,status,created_at) VALUES(?,?,?,?,?,'open',?)");
  addReport.run(resolvedId, listingId, reporterId, 'פרטים שגויים', 'בדיקת טיפול בדיווח', now);
  addReport.run(dismissedId, listingId, secondReporterId, 'מחיר מטעה', 'בדיקת דחיית דיווח', now);
  const headers = { 'x-admin-token': 'test-admin-token', 'content-type': 'application/json' };
  try {
    const queueResponse = await fetch(base + '/api/admin/reports', { headers });
    assert.equal(queueResponse.status, 200);
    const queue = await queueResponse.json();
    assert.ok(queue.items.some(item => item.id === resolvedId));
    assert.ok(queue.items.some(item => item.id === dismissedId));

    const invalid = await fetch(base + `/api/admin/reports/${resolvedId}`, {
      method: 'POST', headers, body: JSON.stringify({ status: 'approved' })
    });
    assert.equal(invalid.status, 400);
    assert.equal(db.prepare('SELECT status FROM listing_reports WHERE id=?').get(resolvedId).status, 'open');

    const resolved = await fetch(base + `/api/admin/reports/${resolvedId}`, {
      method: 'POST', headers, body: JSON.stringify({ status: 'resolved' })
    });
    assert.equal(resolved.status, 200);
    assert.equal((await resolved.json()).ok, true);
    assert.equal(db.prepare('SELECT status FROM listing_reports WHERE id=?').get(resolvedId).status, 'resolved');

    const dismissed = await fetch(base + `/api/admin/reports/${dismissedId}`, {
      method: 'POST', headers, body: JSON.stringify({ status: 'dismissed' })
    });
    assert.equal(dismissed.status, 200);
    assert.equal(db.prepare('SELECT status FROM listing_reports WHERE id=?').get(dismissedId).status, 'dismissed');

    const duplicate = await fetch(base + `/api/admin/reports/${resolvedId}`, {
      method: 'POST', headers, body: JSON.stringify({ status: 'dismissed' })
    });
    assert.equal(duplicate.status, 404, 'closed reports cannot be reviewed twice');
    const after = await (await fetch(base + '/api/admin/reports', { headers })).json();
    assert.equal(after.items.some(item => [resolvedId, dismissedId].includes(item.id)), false);
  } finally {
    db.prepare('DELETE FROM listing_reports WHERE id IN (?,?)').run(resolvedId, dismissedId);
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?)').run(sellerId, reporterId);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(sellerId, reporterId);
  }
});
