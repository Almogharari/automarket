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
  temp = await mkdtemp(join(tmpdir(), 'automarket-request-body-'));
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

test('malformed and non-object JSON request bodies return 400 without server errors', async () => {
  const id = randomUUID(), now = new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
    .run(id, 'Body Validation Owner', `${id}@example.test`, '0501234567', 'test-only', now, 'business', 'basic');
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(digest(token), id, new Date(Date.now() + 86400000).toISOString(), now);
  const headers = { cookie: `am_session=${token}`, 'content-type': 'application/json' };
  try {
    for (const body of ['{"email":', 'null', '[]', '"text"', '42']) {
      const response = await fetch(base + '/api/me/team/invites', { method: 'POST', headers, body });
      assert.equal(response.status, 400, `invalid body ${body} must be a client error`);
      assert.deepEqual(await response.json(), { error: 'invalid_json_body' });
    }
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM seller_team_invites WHERE owner_id=?').get(id).n, 0);
  } finally {
    db.prepare('DELETE FROM seller_team_invites WHERE owner_id=?').run(id);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(id);
    db.prepare('DELETE FROM users WHERE id=?').run(id);
  }
});

test('oversized JSON request bodies return 413 and do not create partial records', async () => {
  const id = randomUUID(), now = new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
    .run(id, 'Oversized Body Owner', `${id}@example.test`, '0501234567', 'test-only', now, 'business', 'basic');
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(digest(token), id, new Date(Date.now() + 86400000).toISOString(), now);
  const headers = { cookie: `am_session=${token}`, 'content-type': 'application/json' };
  try {
    const oversized = JSON.stringify({ email: `blocked-${id}@example.test`, role: 'sales', padding: 'x'.repeat(21_000) });
    const response = await fetch(base + '/api/me/team/invites', {
      method: 'POST', headers, body: oversized
    });
    assert.equal(response.status, 413);
    assert.deepEqual(await response.json(), { error: 'body_too_large' });
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM seller_team_invites WHERE owner_id=?').get(id).n, 0,
      'oversized payloads are rejected before any invitation is persisted');
  } finally {
    db.prepare('DELETE FROM seller_team_invites WHERE owner_id=?').run(id);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(id);
    db.prepare('DELETE FROM users WHERE id=?').run(id);
  }
});
