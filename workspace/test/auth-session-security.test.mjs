import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createHash } from 'node:crypto';

let server, db, base, temp, createdUserId;
before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-auth-session-'));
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
  if (createdUserId) {
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(createdUserId);
    db.prepare('DELETE FROM users WHERE id=?').run(createdUserId);
  }
  if (server?.listening) await new Promise(resolve => server.close(resolve));
  if (temp) await rm(temp, { recursive: true, force: true });
});

test('registration and login issue opaque HttpOnly sessions; invalid credentials never create sessions and login attempts are throttled', async () => {
  const email = `auth-${Date.now()}@example.test`;
  const password = 'SecureTestPass123!';
  const registration = await fetch(`${base}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Auth Acceptance', email, phone: '0501234567', password })
  });
  assert.equal(registration.status, 201);
  const registered = await registration.json();
  createdUserId = registered.user.id;
  const registrationCookie = registration.headers.get('set-cookie') || '';
  assert.match(registrationCookie, /^am_session=[^;]+; HttpOnly; SameSite=Strict; Path=\/; Max-Age=604800/);
  const registrationToken = registrationCookie.match(/^am_session=([^;]+)/)?.[1];
  assert.ok(registrationToken, 'registration issues a session cookie');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id=? AND token_hash=?').get(createdUserId, registrationToken).n, 0,
    'raw session token is never stored in SQLite');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id=?').get(createdUserId).n, 1);

  const login = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: email.toUpperCase(), password })
  });
  assert.equal(login.status, 200, 'login normalizes email casing and accepts the correct password');
  assert.equal((await login.json()).user.id, createdUserId);
  const loginCookie = login.headers.get('set-cookie') || '';
  assert.match(loginCookie, /^am_session=[^;]+; HttpOnly; SameSite=Strict; Path=\/; Max-Age=604800/);
  const loginToken = loginCookie.match(/^am_session=([^;]+)/)?.[1];
  assert.ok(loginToken && loginToken !== registrationToken, 'each login receives a fresh opaque session token');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id=?').get(createdUserId).n, 2);

  for (let attempt = 0; attempt < 9; attempt++) {
    const rejected = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password: 'DefinitelyWrongPassword!' })
    });
    assert.equal(rejected.status, 401, 'wrong credentials are rejected without disclosing whether the email exists');
    assert.equal((await rejected.json()).error, 'invalid_credentials');
  }
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id=?').get(createdUserId).n, 2,
    'failed authentication attempts do not create or revoke sessions');

  const throttled = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  assert.equal(throttled.status, 429, 'the next login attempt is throttled after ten attempts in the window');
  assert.equal((await throttled.json()).error, 'rate_limited');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id=?').get(createdUserId).n, 2,
    'rate limiting does not alter existing sessions');
});


test('expired sessions are deleted on use and logout revokes only the presented session', async () => {
  assert.ok(createdUserId, 'the registration acceptance test created the account');
  const digest = value => createHash('sha256').update(value).digest('hex');
  const now = new Date().toISOString();
  const expiredToken = `expired-${Date.now()}-session`;
  const expiredHash = digest(expiredToken);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(expiredHash, createdUserId, new Date(Date.now() - 60_000).toISOString(), now);

  const expiredResponse = await fetch(`${base}/api/auth/me`, {
    headers: { cookie: `am_session=${expiredToken}` }
  });
  assert.equal(expiredResponse.status, 200);
  assert.equal((await expiredResponse.json()).user, null, 'an expired session never authenticates');
  assert.equal(db.prepare('SELECT 1 FROM sessions WHERE token_hash=?').get(expiredHash), undefined,
    'an expired session is removed when presented');

  const keepToken = `keep-${Date.now()}-session`;
  const logoutToken = `logout-${Date.now()}-session`;
  const keepHash = digest(keepToken);
  const logoutHash = digest(logoutToken);
  const expiry = new Date(Date.now() + 60_000).toISOString();
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(keepHash, createdUserId, expiry, now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(logoutHash, createdUserId, expiry, now);

  const logout = await fetch(`${base}/api/auth/logout`, {
    method: 'POST',
    headers: { cookie: `am_session=${logoutToken}` }
  });
  assert.equal(logout.status, 200);
  assert.equal(db.prepare('SELECT 1 FROM sessions WHERE token_hash=?').get(logoutHash), undefined,
    'logout revokes the presented session');
  assert.ok(db.prepare('SELECT 1 FROM sessions WHERE token_hash=?').get(keepHash),
    'logout preserves other sessions on the same account');
  const cleared = logout.headers.get('set-cookie') || '';
  assert.match(cleared, /Max-Age=0/);
  db.prepare('DELETE FROM sessions WHERE token_hash=?').run(keepHash);
});
