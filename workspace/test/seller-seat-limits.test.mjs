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

test('every seller package enforces its active listing quota atomically and releases deleted slots', async () => {
  const cases = [
    { plan: 'private', type: 'private', limit: 5 },
    { plan: 'basic', type: 'business', limit: 15 },
    { plan: 'advanced', type: 'business', limit: 30 },
    { plan: 'premium', type: 'business', limit: 50 }
  ];
  const createdUsers = [];
  const now = new Date().toISOString();
  const payload = {
    make: 'Toyota', model: 'Corolla', year: 2022, price: 99000, mileage: 24000,
    owners: 1, city: 'חיפה', description: 'רכב שמור עם תיעוד טיפולים מלא',
    phone: '0501234567',
    disclosure: { accident_history: 'unknown', service_history: 'unknown', test_until: '', known_faults: '' }
  };
  try {
    for (const item of cases) {
      const owner = randomUUID(), session = randomBytes(32).toString('base64url');
      db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
        .run(owner, 'Listing Quota Owner', `quota-${owner}@example.test`, '0501234567', 'test-only', now, item.type, item.type === 'business' ? item.plan : '');
      db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
        .run(digest(session), owner, new Date(Date.now() + 86400000).toISOString(), now);
      createdUsers.push(owner);
      const insert = db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)');
      const activeIds = [];
      for (let index = 0; index < item.limit; index++) {
        const id = randomUUID(); activeIds.push(id);
        insert.run(id, 'Toyota', 'Corolla', 2022, 99000, 24000, 1, 'חיפה', 'רכב בדיקה', '0501234567', 'pending_review', now, owner);
      }
      for (const status of ['deleted', 'rejected', 'paused', 'sold']) {
        insert.run(randomUUID(), 'Toyota', 'Corolla', 2022, 99000, 24000, 1, 'חיפה', 'מודעה שאינה צורכת מכסה', '0501234567', status, now, owner);
      }
      const headers = { cookie: `am_session=${session}`, 'content-type': 'application/json' };
      const blocked = await fetch(base + '/api/listings', { method: 'POST', headers, body: JSON.stringify(payload) });
      assert.equal(blocked.status, 409, `${item.plan}: active listings cannot exceed ${item.limit}`);
      const blockedBody = await blocked.json();
      assert.equal(blockedBody.error, 'listing_quota_reached');
      assert.equal(blockedBody.usage.limit, item.limit);
      assert.equal(blockedBody.usage.used, item.limit);
      assert.equal(blockedBody.usage.can_publish, false);

      db.prepare("UPDATE listings SET status='deleted' WHERE id=?").run(activeIds[0]);
      const allowed = await fetch(base + '/api/listings', { method: 'POST', headers, body: JSON.stringify(payload) });
      assert.equal(allowed.status, 201, `${item.plan}: deleting an active listing releases one package slot`);
      const newListingId = (await allowed.json()).id;
      assert.equal(db.prepare("SELECT COUNT(*) AS n FROM listings WHERE seller_id=? AND status NOT IN ('deleted','rejected','paused','sold')").get(owner).n, item.limit);
      db.prepare('DELETE FROM listings WHERE id=?').run(newListingId);
    }
  } finally {
    for (const owner of createdUsers) {
      db.prepare('DELETE FROM listings WHERE seller_id=?').run(owner);
      db.prepare('DELETE FROM sessions WHERE user_id=?').run(owner);
      db.prepare('DELETE FROM users WHERE id=?').run(owner);
    }
  }
});


test('accepted members consume reserved seats and removing a member releases the seat', async () => {
  const owner = randomUUID(), member = randomUUID();
  const ownerSession = randomBytes(32).toString('base64url');
  const memberSession = randomBytes(32).toString('base64url');
  const now = new Date().toISOString();
  const created = [owner, member];
  try {
    db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
      .run(owner, 'Seat Lifecycle Owner', `lifecycle-owner-${owner}@example.test`, '0501234567', 'test-only', now, 'business', 'basic');
    db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)')
      .run(member, 'Seat Lifecycle Member', `lifecycle-member-${member}@example.test`, '0501234567', 'test-only', now, 'private', '');
    db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
      .run(digest(ownerSession), owner, new Date(Date.now() + 86400000).toISOString(), now);
    db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
      .run(digest(memberSession), member, new Date(Date.now() + 86400000).toISOString(), now);
    const ownerHeaders = { cookie: `am_session=${ownerSession}`, 'content-type': 'application/json' };
    const memberHeaders = { cookie: `am_session=${memberSession}`, 'content-type': 'application/json' };

    const invited = await fetch(base + '/api/me/team/invites', {
      method: 'POST', headers: ownerHeaders,
      body: JSON.stringify({ email: `lifecycle-member-${member}@example.test`, role: 'sales' })
    });
    assert.equal(invited.status, 201);
    const invite = await invited.json();
    assert.equal(invite.seats.used, 2);
    assert.equal(invite.seats.pending_invites, 1);

    const blocked = await fetch(base + '/api/me/team/invites', {
      method: 'POST', headers: ownerHeaders,
      body: JSON.stringify({ email: `second-member-${owner}@example.test`, role: 'sales' })
    });
    assert.equal(blocked.status, 409);
    assert.equal((await blocked.json()).error, 'team_seat_limit_reached');

    const accepted = await fetch(base + '/api/me/team/accept', {
      method: 'POST', headers: memberHeaders,
      body: JSON.stringify({ token: invite.invite_token })
    });
    assert.equal(accepted.status, 200);
    const team = await fetch(base + '/api/me/team', { headers: ownerHeaders });
    assert.equal(team.status, 200);
    const teamState = await team.json();
    assert.equal(teamState.seats.used, 2);
    assert.equal(teamState.seats.member_count, 2);
    assert.equal(teamState.seats.pending_invites, 0);

    const revokeAccepted = await fetch(base + `/api/me/team/invites/${invite.id}`, {
      method: 'DELETE', headers: ownerHeaders
    });
    assert.equal(revokeAccepted.status, 200);
    assert.equal((await revokeAccepted.json()).revoked, 0, 'accepted invitation cannot be revoked as pending');

    const removed = await fetch(base + `/api/me/team/members/${member}`, {
      method: 'DELETE', headers: ownerHeaders
    });
    assert.equal(removed.status, 200);
    const afterRemoval = await (await fetch(base + '/api/me/team', { headers: ownerHeaders })).json();
    assert.equal(afterRemoval.seats.used, 1);
    assert.equal(afterRemoval.seats.remaining, 1);

    const replacement = await fetch(base + '/api/me/team/invites', {
      method: 'POST', headers: ownerHeaders,
      body: JSON.stringify({ email: `replacement-${owner}@example.test`, role: 'sales' })
    });
    assert.equal(replacement.status, 201, 'removing an active member releases a seat for a replacement invitation');
  } finally {
    db.prepare('DELETE FROM seller_team_invites WHERE owner_id=?').run(owner);
    db.prepare('DELETE FROM seller_team_members WHERE owner_id=? OR user_id=?').run(owner, member);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?)').run(owner, member);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(owner, member);
  }
});
