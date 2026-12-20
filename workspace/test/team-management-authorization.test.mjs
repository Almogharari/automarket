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
  temp = await mkdtemp(join(tmpdir(), 'automarket-team-auth-'));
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

function createUser(id, role = 'owner') {
  const now = new Date().toISOString();
  const email = `${id}@example.test`;
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
    .run(id, id, email, '0501234567', 'test-only', now, 'business', 'basic');
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(digest(token), id, new Date(Date.now() + 86400000).toISOString(), now);
  return { id, email, role, headers: { cookie: `am_session=${token}`, 'content-type': 'application/json' } };
}

test('team management enforces tenant boundaries and owner/admin role hierarchy', async () => {
  const ownerA = createUser(randomUUID());
  const ownerB = createUser(randomUUID());
  const adminA = createUser(randomUUID(), 'admin');
  const peerAdminA = createUser(randomUUID(), 'admin');
  const salesA = createUser(randomUUID(), 'sales');
  const salesB = createUser(randomUUID(), 'sales');
  const now = new Date().toISOString();
  const inviteA = randomUUID(), inviteB = randomUUID(), ownerInvite = randomUUID();
  const inviteHashA = randomBytes(32).toString('hex'), inviteHashB = randomBytes(32).toString('hex'), ownerInviteToken = randomBytes(32).toString('base64url');

  for (const [member, owner, role] of [[adminA, ownerA, 'admin'], [peerAdminA, ownerA, 'admin'], [salesA, ownerA, 'sales'], [salesB, ownerB, 'sales']]) {
    db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)')
      .run(owner.id, member.id, role, now);
  }
  const addInvite = db.prepare('INSERT INTO seller_team_invites(id,owner_id,email,role,token_hash,expires_at,created_at) VALUES(?,?,?,?,?,?,?)');
  addInvite.run(inviteA, ownerA.id, `pending-a-${ownerA.id}@example.test`, 'sales', inviteHashA, new Date(Date.now() + 86400000).toISOString(), now);
  addInvite.run(inviteB, ownerB.id, `pending-b-${ownerB.id}@example.test`, 'sales', inviteHashB, new Date(Date.now() + 86400000).toISOString(), now);
  addInvite.run(ownerInvite, ownerA.id, ownerB.email, 'sales', digest(ownerInviteToken), new Date(Date.now() + 86400000).toISOString(), now);

  const ids = [ownerA.id, ownerB.id, adminA.id, peerAdminA.id, salesA.id, salesB.id];
  try {
    const salesTeamResponse = await fetch(`${base}/api/me/team`, { headers: salesA.headers });
    assert.equal(salesTeamResponse.status, 200);
    const salesTeam = await salesTeamResponse.json();
    assert.equal(salesTeam.members.length, 1, 'sales members only receive their own basic membership record');
    assert.equal(salesTeam.members[0].user_id, salesA.id);
    assert.equal(salesTeam.seats, null, 'sales members do not receive business seat administration data');
    assert.equal(salesTeam.invites.length, 0);
    assert.equal('metrics' in salesTeam.members[0], false);
    assert.equal('assigned_count' in salesTeam.members[0], false);

    // Team users cannot view or request package changes for their separate member accounts.
    for (const member of [adminA, salesA]) {
      let planResponse = await fetch(`${base}/api/me/plan`, { headers: member.headers });
      assert.equal(planResponse.status, 403);
      assert.equal((await planResponse.json()).error, 'team_plan_restricted');
      planResponse = await fetch(`${base}/api/me/plan-request`, { headers: member.headers });
      assert.equal(planResponse.status, 403);
      planResponse = await fetch(`${base}/api/me/plan-request`, { method: 'POST', headers: member.headers, body: JSON.stringify({ plan: 'premium' }) });
      assert.equal(planResponse.status, 403);
      assert.equal(db.prepare('SELECT COUNT(*) AS n FROM seller_plan_requests WHERE user_id=?').get(member.id).n, 0);
    }
    assert.equal((await fetch(`${base}/api/me/plan`, { headers: ownerA.headers })).status, 200);

    const ownerJoinAttempt = await fetch(`${base}/api/me/team/accept`, { method: 'POST', headers: ownerB.headers, body: JSON.stringify({ token: ownerInviteToken }) });
    assert.equal(ownerJoinAttempt.status, 409);
    assert.equal((await ownerJoinAttempt.json()).error, 'business_owner_cannot_join_team');
    assert.equal(db.prepare('SELECT accepted_at FROM seller_team_invites WHERE id=?').get(ownerInvite).accepted_at, null);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM seller_team_members WHERE user_id=?').get(ownerB.id).n, 0);

    const ownerTeamResponse = await fetch(`${base}/api/me/team`, { headers: ownerA.headers });
    assert.equal(ownerTeamResponse.status, 200);
    const ownerTeam = await ownerTeamResponse.json();
    assert.equal(ownerTeam.members.length, 3);
    assert.ok(ownerTeam.seats.limit > 0);
    assert.ok(ownerTeam.members.every(member => !('metrics' in member) && !('assigned_count' in member)), 'team API does not expose employee performance metrics');

    // An admin cannot revoke an invitation belonging to another business.
    let response = await fetch(`${base}/api/me/team/invites/${inviteB}`, { method: 'DELETE', headers: adminA.headers });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).revoked, 0);
    assert.equal(db.prepare('SELECT revoked_at FROM seller_team_invites WHERE id=?').get(inviteB).revoked_at, null);

    // An authorized admin may revoke an invitation within their own business.
    response = await fetch(`${base}/api/me/team/invites/${inviteA}`, { method: 'DELETE', headers: adminA.headers });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).revoked, 1);

    // Sales users cannot invite or revoke team invitations.
    response = await fetch(`${base}/api/me/team/invites`, {
      method: 'POST', headers: salesA.headers,
      body: JSON.stringify({ email: `new-${salesA.id}@example.test`, role: 'sales' })
    });
    assert.equal(response.status, 403);
    response = await fetch(`${base}/api/me/team/invites/${inviteB}`, { method: 'DELETE', headers: salesA.headers });
    assert.equal(response.status, 403);
    
    // An admin cannot remove a peer admin, while an owner can.
    response = await fetch(`${base}/api/me/team/members/${peerAdminA.id}`, { method: 'DELETE', headers: adminA.headers });
    assert.equal(response.status, 403);
    assert.equal(db.prepare('SELECT 1 FROM seller_team_members WHERE owner_id=? AND user_id=?').get(ownerA.id, peerAdminA.id) !== undefined, true);

    // A member cannot remove itself, and a different business cannot remove this tenant's member.
    response = await fetch(`${base}/api/me/team/members/${adminA.id}`, { method: 'DELETE', headers: adminA.headers });
    assert.equal(response.status, 400);
    response = await fetch(`${base}/api/me/team/members/${salesA.id}`, { method: 'DELETE', headers: ownerB.headers });
    assert.equal(response.status, 404);
    assert.equal(db.prepare('SELECT 1 FROM seller_team_members WHERE owner_id=? AND user_id=?').get(ownerA.id, salesA.id) !== undefined, true);

    response = await fetch(`${base}/api/me/team/members/${peerAdminA.id}`, { method: 'DELETE', headers: ownerA.headers });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).removed, true);
    assert.equal(db.prepare('SELECT 1 FROM seller_team_members WHERE owner_id=? AND user_id=?').get(ownerA.id, peerAdminA.id), undefined);
  } finally {
    db.prepare('DELETE FROM seller_team_invites WHERE id IN (?,?,?)').run(inviteA, inviteB, ownerInvite);
    db.prepare('DELETE FROM seller_team_members WHERE owner_id IN (?,?) OR user_id IN (?,?,?,?)')
      .run(ownerA.id, ownerB.id, adminA.id, peerAdminA.id, salesA.id, salesB.id);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?,?,?,?,?)').run(...ids);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?,?,?,?)').run(...ids);
  }
});


test('admin cannot convert an existing team member into a business owner', async () => {
  const owner = createUser(randomUUID());
  const member = createUser(randomUUID());
  const now = new Date().toISOString();
  const requestId = randomUUID();
  db.prepare("UPDATE users SET seller_type='private',business_plan='' WHERE id=?").run(member.id);
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)')
    .run(owner.id, member.id, 'sales', now);
  db.prepare("INSERT INTO seller_plan_requests(id,user_id,requested_plan,status,created_at) VALUES(?,?,?,'pending',?)")
    .run(requestId, member.id, 'premium', now);
  try {
    const direct = await fetch(`${base}/api/admin/seller-plan`, {
      method: 'POST',
      headers: { 'x-admin-token': 'test-admin-token', 'content-type': 'application/json' },
      body: JSON.stringify({ user_id: member.id, plan: 'advanced' })
    });
    assert.equal(direct.status, 409);
    assert.equal((await direct.json()).error, 'team_member_cannot_be_business_owner');
    assert.equal(db.prepare('SELECT seller_type,business_plan FROM users WHERE id=?').get(member.id).seller_type, 'private');
    assert.equal(db.prepare('SELECT 1 FROM seller_team_members WHERE owner_id=? AND user_id=?').get(owner.id, member.id) !== undefined, true);

    const approval = await fetch(`${base}/api/admin/plan-requests/${requestId}`, {
      method: 'POST',
      headers: { 'x-admin-token': 'test-admin-token', 'content-type': 'application/json' },
      body: JSON.stringify({ decision: 'approve' })
    });
    assert.equal(approval.status, 409);
    assert.equal((await approval.json()).error, 'team_member_cannot_be_business_owner');
    assert.equal(db.prepare('SELECT status FROM seller_plan_requests WHERE id=?').get(requestId).status, 'pending');
    assert.equal(db.prepare('SELECT seller_type FROM users WHERE id=?').get(member.id).seller_type, 'private');
  } finally {
    db.prepare('DELETE FROM seller_plan_requests WHERE id=?').run(requestId);
    db.prepare('DELETE FROM seller_team_members WHERE owner_id=? AND user_id=?').run(owner.id, member.id);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?)').run(owner.id, member.id);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(owner.id, member.id);
  }
});
