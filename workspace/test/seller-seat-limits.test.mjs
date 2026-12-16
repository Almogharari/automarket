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
  temp = await mkdtemp(join(tmpdir(), 'automarket-seat-limits-'));
  process.env.NODE_ENV = 'test';
  process.env.ADMIN_TOKEN = 'test-admin-token';
  process.env.AUTOMARKET_DB = join(temp, 'test.sqlite');
  process.env.AUTOMARKET_UPLOAD_DIR = join(temp, 'uploads');
  const mod = await import('../server.mjs');
  server = mod.server; db = mod.db;
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
  if (temp) await rm(temp, { recursive: true, force: true });
});

test('business plan seats reserve pending invitations and enforce each package allowance', async () => {
  const now = new Date().toISOString();
  const cases = [
    { plan: 'basic', seats: 2 },
    { plan: 'advanced', seats: 5 },
    { plan: 'premium', seats: 10 }
  ];
  const created = [];
  try {
    for (const item of cases) {
      const owner = randomUUID(), session = randomBytes(32).toString('base64url');
      const email = `owner-${owner}@example.test`;
      db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
        .run(owner, 'Seat Test Owner', email, '0501234567', 'test-only', now, 'business', item.plan);
      db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
        .run(digest(session), owner, new Date(Date.now() + 86400000).toISOString(), now);
      created.push(owner);
      const headers = { cookie: `am_session=${session}`, 'content-type': 'application/json' };

      for (let index = 0; index < item.seats - 1; index++) {
        const response = await fetch(base + '/api/me/team/invites', {
          method: 'POST', headers,
          body: JSON.stringify({ email: `member-${index}-${owner}@example.test`, role: 'sales' })
        });
        assert.equal(response.status, 201, `${item.plan}: invitation ${index + 1} fits the plan`);
        const payload = await response.json();
        assert.equal(payload.seats.limit, item.seats);
        assert.equal(payload.seats.used, index + 2, 'owner plus pending invitations reserve seats');
        assert.equal(payload.seats.remaining, item.seats - index - 2);
      }

      const blocked = await fetch(base + '/api/me/team/invites', {
        method: 'POST', headers,
        body: JSON.stringify({ email: `overflow-${owner}@example.test`, role: 'sales' })
      });
      assert.equal(blocked.status, 409, `${item.plan}: no invitation may exceed the seat allowance`);
      assert.equal((await blocked.json()).error, 'team_seat_limit_reached');
    }
  } finally {
    for (const owner of created) {
      db.prepare('DELETE FROM seller_team_invites WHERE owner_id=?').run(owner);
      db.prepare('DELETE FROM sessions WHERE user_id=?').run(owner);
      db.prepare('DELETE FROM users WHERE id=?').run(owner);
    }
  }
});

test('private sellers cannot create team invitations', async () => {
  const owner = randomUUID(), session = randomBytes(32).toString('base64url');
  const now = new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
    .run(owner, 'Private Seat Test', `private-${owner}@example.test`, '0501234567', 'test-only', now, 'private', '');
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(digest(session), owner, new Date(Date.now() + 86400000).toISOString(), now);
  try {
    const response = await fetch(base + '/api/me/team/invites', {
      method: 'POST',
      headers: { cookie: `am_session=${session}`, 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'not-allowed@example.test', role: 'sales' })
    });
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error, 'team_permission_denied');
  } finally {
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(owner);
    db.prepare('DELETE FROM users WHERE id=?').run(owner);
  }
});
