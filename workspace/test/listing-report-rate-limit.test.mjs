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
  temp = await mkdtemp(join(tmpdir(), 'automarket-report-limit-'));
  process.env.NODE_ENV = 'test';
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

function createUser(id, name) {
  const now = new Date().toISOString();
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
    .run(id, name, `${id}@example.test`, '0501234567', 'test-only', now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(digest(token), id, new Date(Date.now() + 86400000).toISOString(), now);
  return { id, headers: { cookie: `am_session=${token}`, 'content-type': 'application/json' } };
}

test('listing reports are rate-limited per signed-in account without blocking another buyer', async () => {
  const reporter = createUser(randomUUID(), 'Report Buyer A');
  const otherReporter = createUser(randomUUID(), 'Report Buyer B');
  const seller = createUser(randomUUID(), 'Report Seller');
  const listingIds = Array.from({ length: 6 }, () => randomUUID());
  const now = new Date().toISOString();
  for (const id of listingIds) {
    db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)")
      .run(id, 'Toyota', 'Corolla', 2022, 99000, 24000, 1, 'חיפה', 'רכב שמור לצורך בדיקת דיווחים', '0501234567', now, seller.id);
  }
  const submit = (user, listingId) => fetch(base + '/api/listings/report', {
    method: 'POST', headers: user.headers,
    body: JSON.stringify({ listing_id: listingId, reason: 'פרטים שגויים', message: 'בדיקת מנגנון דיווח' })
  });
  try {
    for (const id of listingIds.slice(0, 5)) {
      const response = await submit(reporter, id);
      assert.equal(response.status, 201);
    }
    const blocked = await submit(reporter, listingIds[5]);
    assert.equal(blocked.status, 429);
    assert.equal((await blocked.json()).error, 'rate_limited');

    const independent = await submit(otherReporter, listingIds[5]);
    assert.equal(independent.status, 201, 'the limit is scoped to the reporting account');
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_reports WHERE user_id=?').get(reporter.id).n, 5);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_reports WHERE user_id=?').get(otherReporter.id).n, 1);
  } finally {
    db.prepare('DELETE FROM listings WHERE id IN (?,?,?,?,?,?)').run(...listingIds);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?,?)').run(reporter.id, otherReporter.id, seller.id);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?)').run(reporter.id, otherReporter.id, seller.id);
  }
});
