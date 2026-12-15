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
  temp = await mkdtemp(join(tmpdir(), 'automarket-team-isolation-'));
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

test('a team account can accept only one business invitation, even when two acceptances race', async () => {
  const now = new Date().toISOString();
  const ownerA = randomUUID(), ownerB = randomUUID(), member = randomUUID();
  const session = randomBytes(32).toString('base64url');
  const tokenA = randomBytes(32).toString('base64url'), tokenB = randomBytes(32).toString('base64url');
  const email = `team-member-${member}@example.test`;
  for (const [id, name, address] of [[ownerA, 'Business A', `owner-a-${ownerA}@example.test`], [ownerB, 'Business B', `owner-b-${ownerB}@example.test`], [member, 'Team Member', email]]) {
    db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
      .run(id, name, address, '0501234567', 'test-only', now, id === ownerA || id === ownerB ? 'business' : 'private', id === ownerA || id === ownerB ? 'basic' : '');
  }
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(digest(session), member, new Date(Date.now() + 86400000).toISOString(), now);
  const invite = db.prepare('INSERT INTO seller_team_invites(id,owner_id,email,role,token_hash,expires_at,created_at) VALUES(?,?,?,?,?,?,?)');
  invite.run(randomUUID(), ownerA, email, 'sales', digest(tokenA), new Date(Date.now() + 86400000).toISOString(), now);
  invite.run(randomUUID(), ownerB, email, 'admin', digest(tokenB), new Date(Date.now() + 86400000).toISOString(), now);
  const headers = { cookie: `am_session=${session}`, 'content-type': 'application/json' };
  try {
    const responses = await Promise.all([tokenA, tokenB].map(token => fetch(base + '/api/me/team/accept', { method: 'POST', headers, body: JSON.stringify({ token }) })));
    const statuses = responses.map(response => response.status).sort();
    assert.deepEqual(statuses, [200, 409]);
    const memberships = db.prepare('SELECT owner_id,role FROM seller_team_members WHERE user_id=?').all(member);
    assert.equal(memberships.length, 1);
    const acceptedInvites = db.prepare('SELECT COUNT(*) AS n FROM seller_team_invites WHERE email=? AND accepted_at IS NOT NULL').get(email).n;
    assert.equal(acceptedInvites, 1);
    assert.throws(() => db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(ownerB, member, 'sales', now), /UNIQUE constraint failed/);
  } finally {
    db.prepare('DELETE FROM seller_team_members WHERE user_id=?').run(member);
    db.prepare('DELETE FROM seller_team_invites WHERE email=?').run(email);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(member);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?)').run(ownerA, ownerB, member);
  }
});
