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
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?)').run(sellerId, reporterId);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(sellerId, reporterId);
  }
});

test('configured admin credential can access protected review queues', async () => {
  const headers = { 'x-admin-token': 'test-admin-token' };
  assert.equal((await fetch(base + '/api/admin/plan-requests', { headers })).status, 200);
  assert.equal((await fetch(base + '/api/admin/reports', { headers })).status, 200);
  assert.equal((await fetch(base + '/api/admin/pending', { headers })).status, 200);
});
