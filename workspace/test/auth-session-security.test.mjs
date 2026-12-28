import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';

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
