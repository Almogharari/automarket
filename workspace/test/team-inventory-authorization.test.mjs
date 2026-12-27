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
  temp = await mkdtemp(join(tmpdir(), 'automarket-inventory-auth-'));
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

function createUser(id) {
  const now = new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
    .run(id, id, `${id}@example.test`, '0501234567', 'test-only', now, 'business', 'basic');
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(digest(token), id, new Date(Date.now() + 86400000).toISOString(), now);
  return { id, headers: { cookie: `am_session=${token}`, 'content-type': 'application/json' } };
}

function createListing(id, ownerId) {
  const now = new Date().toISOString();
  db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, 'Toyota', 'Corolla', 2022, 99000, 24000, 1, 'חיפה', 'רכב שמור', '0501234567', 'published', now, ownerId);
}

test('team inventory tasks enforce tenant boundaries and admin-only access', async () => {
  const ownerA = createUser(randomUUID());
  const ownerB = createUser(randomUUID());
  const adminA = createUser(randomUUID());
  const salesA = createUser(randomUUID());
  const now = new Date().toISOString();
  const listingA = randomUUID(), listingB = randomUUID(), taskA = randomUUID(), taskB = randomUUID();
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(ownerA.id, adminA.id, 'admin', now);
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(ownerA.id, salesA.id, 'sales', now);
  createListing(listingA, ownerA.id); createListing(listingB, ownerB.id);
  const addTask = db.prepare('INSERT INTO seller_listing_tasks(id,owner_id,listing_id,created_by,assigned_to,title,description,status,due_date,created_at) VALUES(?,?,?,?,?,?,?,\'open\',?,?)');
  addTask.run(taskA, ownerA.id, listingA, ownerA.id, adminA.id, 'Tenant A task', '', null, now);
  addTask.run(taskB, ownerB.id, listingB, ownerB.id, ownerB.id, 'Tenant B task', '', null, now);
  try {
    let response = await fetch(base + '/api/me/team/inventory/tasks', { headers: ownerA.headers });
    assert.equal(response.status, 200);
    let data = await response.json();
    assert.deepEqual(data.items.map(x => x.id), [taskA], 'business owner sees only own tasks');

    response = await fetch(base + '/api/me/team/inventory/tasks', { headers: adminA.headers });
    assert.equal(response.status, 200);
    data = await response.json();
    assert.deepEqual(data.items.map(x => x.id), [taskA], 'business admin sees only own tenant tasks');

    response = await fetch(base + '/api/me/team/inventory/tasks/' + taskB, {
      method: 'PATCH', headers: ownerA.headers, body: JSON.stringify({ status: 'done' })
    });
    assert.equal(response.status, 404, 'foreign tenant task cannot be modified');
    assert.equal(db.prepare('SELECT status FROM seller_listing_tasks WHERE id=?').get(taskB).status, 'open');

    response = await fetch(base + '/api/me/team/inventory/tasks', { headers: salesA.headers });
    assert.equal(response.status, 403, 'sales role cannot access inventory task administration');

    response = await fetch(base + '/api/me/team/inventory/tasks', {
      method: 'POST', headers: adminA.headers,
      body: JSON.stringify({ listing_id: listingB, title: 'Cross-tenant task' })
    });
    assert.equal(response.status, 404, 'admin cannot create a task on another business listing');
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM seller_listing_tasks WHERE title='Cross-tenant task'").get().n, 0);
  } finally {
    db.prepare('DELETE FROM seller_listing_tasks WHERE id IN (?,?)').run(taskA, taskB);
    db.prepare('DELETE FROM seller_team_members WHERE owner_id=? OR user_id IN (?,?)').run(ownerA.id, adminA.id, salesA.id);
    db.prepare('DELETE FROM listings WHERE id IN (?,?)').run(listingA, listingB);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?,?,?)').run(ownerA.id, ownerB.id, adminA.id, salesA.id);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?,?)').run(ownerA.id, ownerB.id, adminA.id, salesA.id);
  }
});

test('team roster and membership mutations enforce owner and tenant boundaries', async () => {
  const ownerA = createUser(randomUUID());
  const ownerB = createUser(randomUUID());
  const adminA = createUser(randomUUID());
  const adminB = createUser(randomUUID());
  const salesA = createUser(randomUUID());
  const now = new Date().toISOString();
  const inviteA = randomUUID(), inviteB = randomUUID();
  const insertInvite = db.prepare('INSERT INTO seller_team_invites(id,owner_id,email,role,token_hash,expires_at,created_at) VALUES(?,?,?,?,?,?,?)');
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(ownerA.id, adminA.id, 'admin', now);
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(ownerA.id, salesA.id, 'sales', now);
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(ownerB.id, adminB.id, 'admin', now);
  insertInvite.run(inviteA, ownerA.id, 'invite-a@example.test', 'sales', digest(randomBytes(32).toString('base64url')), new Date(Date.now()+86400000).toISOString(), now);
  insertInvite.run(inviteB, ownerB.id, 'invite-b@example.test', 'sales', digest(randomBytes(32).toString('base64url')), new Date(Date.now()+86400000).toISOString(), now);
  try {
    let response = await fetch(base + '/api/me/team', { headers: salesA.headers });
    assert.equal(response.status, 200);
    let data = await response.json();
    assert.deepEqual(data.members.map(x => x.user_id), [salesA.id],
      'sales member sees only their own roster entry');
    assert.equal(data.can_manage, false);
    assert.deepEqual(data.invites, [], 'sales member cannot read pending invitations');

    response = await fetch(base + '/api/me/team', { headers: adminA.headers });
    assert.equal(response.status, 200);
    data = await response.json();
    assert.deepEqual(data.members.map(x => x.user_id).sort(), [adminA.id, salesA.id].sort(),
      'business admin sees only the own tenant roster');

    response = await fetch(base + '/api/me/team/invites/' + inviteB, {
      method: 'DELETE', headers: adminA.headers
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).revoked, 0,
      'business admin cannot revoke another tenant invitation');
    assert.equal(db.prepare('SELECT revoked_at FROM seller_team_invites WHERE id=?').get(inviteB).revoked_at, null);

    response = await fetch(base + '/api/me/team/members/' + adminB.id, {
      method: 'DELETE', headers: ownerA.headers
    });
    assert.equal(response.status, 404, 'business owner cannot remove a member of another tenant');
    assert.ok(db.prepare('SELECT 1 FROM seller_team_members WHERE owner_id=? AND user_id=?').get(ownerB.id, adminB.id));

    response = await fetch(base + '/api/me/team/members/' + adminA.id, {
      method: 'DELETE', headers: adminA.headers
    });
    assert.equal(response.status, 400, 'team member cannot remove their own membership');

    response = await fetch(base + '/api/me/team/members/' + salesA.id, {
      method: 'DELETE', headers: adminA.headers
    });
    assert.equal(response.status, 200, 'same-tenant admin may remove a sales member');
    assert.equal(db.prepare('SELECT 1 FROM seller_team_members WHERE owner_id=? AND user_id=?').get(ownerA.id, salesA.id), undefined);
  } finally {
    db.prepare('DELETE FROM seller_team_invites WHERE id IN (?,?)').run(inviteA, inviteB);
    db.prepare('DELETE FROM seller_team_members WHERE owner_id IN (?,?) OR user_id IN (?,?,?)')
      .run(ownerA.id, ownerB.id, adminA.id, adminB.id, salesA.id);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?,?,?,?)')
      .run(ownerA.id, ownerB.id, adminA.id, adminB.id, salesA.id);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?,?,?)')
      .run(ownerA.id, ownerB.id, adminA.id, adminB.id, salesA.id);
  }
});
