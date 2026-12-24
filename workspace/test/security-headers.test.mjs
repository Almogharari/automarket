import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';

let server, base, temp;
before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-security-headers-'));
  process.env.NODE_ENV = 'test';
  process.env.ADMIN_TOKEN = 'test-only-admin-token';
  process.env.AUTOMARKET_DB = join(temp, 'test.sqlite');
  process.env.AUTOMARKET_UPLOAD_DIR = join(temp, 'uploads');
  const mod = await import('../server.mjs');
  server = mod.server;
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
  if (temp) await rm(temp, { recursive: true, force: true });
});

test('baseline browser security headers are present on API responses', async () => {
  const response = await fetch(`${base}/api/health`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('x-frame-options'), 'DENY');
  assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(response.headers.get('permissions-policy'), 'camera=(), microphone=(), geolocation=()');
});

test('production HTTPS behind a trusted TLS proxy gets HSTS and Secure logout cookies', async () => {
  const previousMode = process.env.NODE_ENV;
  const previousTrust = process.env.TRUST_PROXY;
  process.env.NODE_ENV = 'production';
  process.env.TRUST_PROXY = '1';
  try {
    const host = new URL(base).host;
    const health = await fetch(`${base}/api/health`, { headers: { 'x-forwarded-proto': 'https' } });
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('strict-transport-security'), 'max-age=31536000');
    const logout = await fetch(`${base}/api/auth/logout`, {
      method: 'POST',
      headers: { origin: `https://${host}`, 'x-forwarded-proto': 'https', cookie: 'am_session=expired-test-session' }
    });
    assert.equal(logout.status, 200);
    const cookie = logout.headers.get('set-cookie') || '';
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Strict/i);
    assert.match(cookie, /Max-Age=0/i);
    assert.match(cookie, /Secure/i);
  } finally {
    if (previousMode === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previousMode;
    if (previousTrust === undefined) delete process.env.TRUST_PROXY; else process.env.TRUST_PROXY = previousTrust;
  }
});

test('production HTTP without a trusted TLS proxy does not emit HSTS but still clears cookies securely', async () => {
  const previousMode = process.env.NODE_ENV;
  const previousTrust = process.env.TRUST_PROXY;
  process.env.NODE_ENV = 'production';
  delete process.env.TRUST_PROXY;
  try {
    const health = await fetch(`${base}/api/health`);
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('strict-transport-security'), null);
    const logout = await fetch(`${base}/api/auth/logout`, {
      method: 'POST', headers: { origin: base, cookie: 'am_session=expired-test-session' }
    });
    assert.equal(logout.status, 200);
    const cookie = logout.headers.get('set-cookie') || '';
    assert.match(cookie, /Max-Age=0/i);
    assert.match(cookie, /Secure/i);
  } finally {
    if (previousMode === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previousMode;
    if (previousTrust === undefined) delete process.env.TRUST_PROXY; else process.env.TRUST_PROXY = previousTrust;
  }
});
