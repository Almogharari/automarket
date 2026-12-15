import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';

let server, db, base, temp;
before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-search-'));
  process.env.NODE_ENV = 'test';
  process.env.AUTOMARKET_DB = join(temp, 'test.sqlite');
  process.env.AUTOMARKET_UPLOAD_DIR = join(temp, 'uploads');
  const mod = await import('../server.mjs'); server = mod.server; db = mod.db;
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { if (server?.listening) await new Promise(resolve => server.close(resolve)); if (temp) await rm(temp, { recursive: true, force: true }); });

test('public search matches every query term across vehicle fields and description', async () => {
  const id = randomUUID(), now = new Date().toISOString();
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?)")
    .run(id, 'Toyota', '3', 2022, 99000, 24000, 1, 'חיפה', 'רכב משפחתי שמור עם מצלמת רוורס', '0501234567', now);
  try {
    const acrossFields = await fetch(`${base}/api/listings?q=${encodeURIComponent('Toyota חיפה')}`);
    assert.equal(acrossFields.status, 200);
    assert.equal((await acrossFields.json()).items.some(x => x.id === id), true);

    const descriptionTerm = await fetch(`${base}/api/listings?q=${encodeURIComponent('Toyota מצלמת')}`);
    assert.equal((await descriptionTerm.json()).items.some(x => x.id === id), true);

    const allTermsRequired = await fetch(`${base}/api/listings?q=${encodeURIComponent('Toyota תל אביב')}`);
    assert.equal((await allTermsRequired.json()).items.some(x => x.id === id), false);

    const oneCharacterModelTerm = await fetch(`${base}/api/listings?q=${encodeURIComponent('Toyota 3')}`);
    assert.equal((await oneCharacterModelTerm.json()).items.some(x => x.id === id), true);
  } finally { db.prepare('DELETE FROM listings WHERE id=?').run(id); }
});

test('public search sorting is deterministic when primary sort values are equal', async () => {
  const ids = [randomUUID(), randomUUID()], now = new Date().toISOString();
  const insert = db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?)");
  for (const id of ids) insert.run(id, 'Honda', 'Civic', 2021, 85000, 40000, 1, 'נתניה', 'רכב שמור', '0501234567', now);
  try {
    const response = await fetch(`${base}/api/listings?q=Honda&sort=price_asc`);
    const items = (await response.json()).items.filter(x => ids.includes(x.id));
    assert.deepEqual(items.map(x => x.id), [...ids].sort().reverse());
  } finally { for (const id of ids) db.prepare('DELETE FROM listings WHERE id=?').run(id); }
});
