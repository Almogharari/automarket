import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { randomBytes, randomUUID, createHash } from 'node:crypto';

let server, db, base, temp;
const hash = value => createHash('sha256').update(value).digest('hex');
const foreignOrigin = 'https://attacker.example';

before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-origin-security-'));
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

function createUser(id, sellerType = 'business') {
  const now = new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
    .run(id, id, `${id}@example.test`, '0501234567', 'test-only', now, sellerType, sellerType === 'business' ? 'basic' : '');
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(hash(token), id, new Date(Date.now() + 86400000).toISOString(), now);
  return { id, token, headers: { cookie: `am_session=${token}`, 'content-type': 'application/json', origin: foreignOrigin } };
}

test('foreign Origin is rejected before team and seller-profile mutations', async () => {
  const owner = createUser(randomUUID());
  const member = createUser(randomUUID(), 'private');
  const memberId = member.id;
  const inviteId = randomUUID();
  const inviteToken = randomBytes(32).toString('base64url');
  const now = new Date().toISOString();
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)')
    .run(owner.id, memberId, 'sales', now);
  db.prepare('INSERT INTO seller_team_invites(id,owner_id,email,role,token_hash,expires_at,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(inviteId, owner.id, `pending-${owner.id}@example.test`, 'sales', hash(inviteToken), new Date(Date.now() + 86400000).toISOString(), now);

  const profileBefore = db.prepare('SELECT * FROM seller_profiles WHERE user_id=?').get(owner.id);
  try {
    let response = await fetch(`${base}/api/me/team/invites`, {
      method: 'POST', headers: owner.headers,
      body: JSON.stringify({ email: `new-${owner.id}@example.test`, role: 'sales' })
    });
    assert.equal(response.status, 403);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM seller_team_invites WHERE owner_id=?').get(owner.id).n, 1);

    response = await fetch(`${base}/api/me/team/accept`, {
      method: 'POST', headers: member.headers,
      body: JSON.stringify({ token: inviteToken })
    });
    assert.equal(response.status, 403);
    assert.equal(db.prepare('SELECT accepted_at FROM seller_team_invites WHERE id=?').get(inviteId).accepted_at, null);

    response = await fetch(`${base}/api/me/team/invites/${inviteId}`, {
      method: 'DELETE', headers: owner.headers
    });
    assert.equal(response.status, 403);
    assert.equal(db.prepare('SELECT revoked_at FROM seller_team_invites WHERE id=?').get(inviteId).revoked_at, null);

    response = await fetch(`${base}/api/me/team/members/${memberId}`, {
      method: 'DELETE', headers: owner.headers
    });
    assert.equal(response.status, 403);
    assert.ok(db.prepare('SELECT 1 FROM seller_team_members WHERE owner_id=? AND user_id=?').get(owner.id, memberId));

    response = await fetch(`${base}/api/me/seller-profile`, {
      method: 'PUT', headers: owner.headers,
      body: JSON.stringify({ business_name: 'Injected profile', city: 'חיפה', public_phone: true })
    });
    assert.equal(response.status, 403);
    const profileAfter = db.prepare('SELECT * FROM seller_profiles WHERE user_id=?').get(owner.id);
    assert.deepEqual(profileAfter || null, profileBefore || null);
  } finally {
    db.prepare('DELETE FROM seller_team_invites WHERE id=?').run(inviteId);
    db.prepare('DELETE FROM seller_team_members WHERE owner_id=? OR user_id=?').run(owner.id, memberId);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?)').run(owner.id, memberId);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(owner.id, memberId);
  }
});

test('Origin validation rejects a same-host request using the wrong scheme and supports a trusted TLS proxy', async () => {
  const user = createUser(randomUUID(), 'private');
  const noOrigin = { cookie: user.headers.cookie, 'content-type': 'application/json' };
  const httpsOrigin = `https://${new URL(base).host}`;
  const previousTrustProxy = process.env.TRUST_PROXY;
  try {
    const rejected = await fetch(`${base}/api/me/preferences`, {
      method: 'POST',
      headers: { ...noOrigin, origin: httpsOrigin },
      body: JSON.stringify({ preferred_city: 'נתניה' })
    });
    assert.equal(rejected.status, 403, 'same host with a different scheme is cross-origin');
    assert.equal(db.prepare('SELECT preferred_city FROM users WHERE id=?').get(user.id).preferred_city, '');

    process.env.TRUST_PROXY = '1';
    const accepted = await fetch(`${base}/api/me/preferences`, {
      method: 'POST',
      headers: { ...noOrigin, origin: httpsOrigin, 'x-forwarded-proto': 'https' },
      body: JSON.stringify({ preferred_city: 'חיפה' })
    });
    assert.equal(accepted.status, 200, 'trusted proxy protocol is used for HTTPS origin comparison');
    assert.equal(db.prepare('SELECT preferred_city FROM users WHERE id=?').get(user.id).preferred_city, 'חיפה');

    const rejectedProxyScheme = await fetch(`${base}/api/me/preferences`, {
      method: 'POST',
      headers: { ...noOrigin, origin: httpsOrigin, 'x-forwarded-proto': 'http' },
      body: JSON.stringify({ preferred_city: 'קריות' })
    });
    assert.equal(rejectedProxyScheme.status, 403);
    assert.equal(db.prepare('SELECT preferred_city FROM users WHERE id=?').get(user.id).preferred_city, 'חיפה');
  } finally {
    if (previousTrustProxy === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = previousTrustProxy;
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(user.id);
    db.prepare('DELETE FROM users WHERE id=?').run(user.id);
  }
});

test('same-origin and requests without an Origin header remain supported', async () => {
  const user = createUser(randomUUID(), 'private');
  const noOrigin = { cookie: user.headers.cookie, 'content-type': 'application/json' };
  const same = { ...noOrigin, origin: base };
  try {
    let response = await fetch(`${base}/api/me/preferences`, {
      method: 'POST', headers: noOrigin, body: JSON.stringify({ preferred_city: 'חיפה' })
    });
    assert.equal(response.status, 200);
    response = await fetch(`${base}/api/me/preferences`, {
      method: 'POST', headers: same, body: JSON.stringify({ preferred_city: 'נתניה' })
    });
    assert.equal(response.status, 200);
    assert.equal(db.prepare('SELECT preferred_city FROM users WHERE id=?').get(user.id).preferred_city, 'נתניה');
  } finally {
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(user.id);
    db.prepare('DELETE FROM users WHERE id=?').run(user.id);
  }
});
