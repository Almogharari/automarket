import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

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


test('public search prioritizes only a current recorded price reduction', async () => {
  const ids=[randomUUID(),randomUUID(),randomUUID()], now=new Date().toISOString();
  const insert=db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?)");
  insert.run(ids[0],'Toyota','Corolla',2022,90000,30000,1,'חיפה','מחיר עודכן','0501234567',now);
  insert.run(ids[1],'Honda','Civic',2021,85000,40000,1,'נתניה','ללא שינוי מחיר','0501234567',now);
  insert.run(ids[2],'Mazda','3',2020,95000,50000,1,'עפולה','מחיר עלה','0501234567',now);
  const history=db.prepare('INSERT INTO listing_price_history(id,listing_id,old_price,new_price,recorded_at) VALUES(?,?,?,?,?)');
  history.run(randomUUID(),ids[0],100000,90000,now);
  history.run(randomUUID(),ids[1],null,85000,now);
  history.run(randomUUID(),ids[2],90000,95000,now);
  try {
    const response=await fetch(`${base}/api/listings?sort=price_drop&limit=48`);
    assert.equal(response.status,200);
    const data=await response.json(), found=data.items.filter(x=>ids.includes(x.id));
    assert.equal(found[0].id,ids[0]);
    assert.equal(found.find(x=>x.id===ids[0]).previous_price,100000);
    assert.equal(found.find(x=>x.id===ids[1]).previous_price,null);
    assert.equal(found.find(x=>x.id===ids[2]).previous_price,null);
  } finally { db.prepare('DELETE FROM listings WHERE id IN (?,?,?)').run(...ids); }
});

test('listing cards explain a real price reduction as an asking-price change', async () => {
  const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
  assert.match(html,/value="price_drop">ירידות מחיר משמעותיות/);
  assert.match(html,/sort:\['newest','relevance','price_asc','price_desc','mileage_asc','year_desc','price_drop','info_desc'\]/);
  assert.match(html,/הוזלה של ₪\$\{fmt\(priceDrop\)\}/);
  assert.match(html,/מחיר מבוקש/);
});


test('public search relevance ranks exact make and model matches above weaker text matches', async () => {
  const ids=[randomUUID(),randomUUID(),randomUUID()], now=new Date().toISOString();
  const insert=db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?)");
  insert.run(ids[0],'Toyota','Corolla',2022,90000,30000,1,'חיפה','רכב משפחתי שמור','0501234567',now);
  insert.run(ids[1],'Honda','Civic',2021,85000,40000,1,'Toyota','Toyota ברכב שמור','0501234567',now);
  insert.run(ids[2],'Toyota','Yaris',2020,70000,50000,1,'עפולה','רכב שמור','0501234567',now);
  try {
    const response=await fetch(`${base}/api/listings?q=Toyota&sort=relevance`);
    assert.equal(response.status,200);
    const found=(await response.json()).items.filter(x=>ids.includes(x.id));
    assert.deepEqual(found.slice(0,2).map(x=>x.id).sort(),[ids[0],ids[2]].sort());
    assert.equal(found[2].id,ids[1]);
  } finally { db.prepare('DELETE FROM listings WHERE id IN (?,?,?)').run(...ids); }
});

test('relevance sorting falls back to newest when the query is empty', async () => {
  const ids=[randomUUID(),randomUUID()], dates=['2026-01-01T00:00:00.000Z','2026-02-01T00:00:00.000Z'];
  const insert=db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?)");
  insert.run(ids[0],'Toyota','Corolla',2022,90000,30000,1,'חיפה','רכב שמור','0501234567',dates[0]);
  insert.run(ids[1],'Honda','Civic',2021,85000,40000,1,'נתניה','רכב שמור','0501234567',dates[1]);
  try {
    const response=await fetch(`${base}/api/listings?sort=relevance`);
    const found=(await response.json()).items.filter(x=>ids.includes(x.id));
    assert.deepEqual(found.map(x=>x.id),[ids[1],ids[0]]);
  } finally { db.prepare('DELETE FROM listings WHERE id IN (?,?)').run(...ids); }
});


test('public search normalizes Hebrew niqqud before matching listing text', async () => {
  const id=randomUUID(), now=new Date().toISOString();
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?)")
    .run(id,'Toyota','Corolla',2022,99000,24000,1,'תל אביב','רכב משפחתי שמור','0501234567',now);
  try {
    const response=await fetch(`${base}/api/listings?q=${encodeURIComponent('תֵּל אָבִיב')}`);
    assert.equal(response.status,200);
    assert.equal((await response.json()).items.some(x=>x.id===id),true);
  } finally { db.prepare('DELETE FROM listings WHERE id=?').run(id); }
});

test('public search remains case-insensitive after Unicode normalization', async () => {
  const id=randomUUID(), now=new Date().toISOString();
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?)")
    .run(id,'Toyota','Corolla',2022,99000,24000,1,'Haifa','Family car','0501234567',now);
  try {
    const response=await fetch(`${base}/api/listings?q=TOYOTA`);
    assert.equal((await response.json()).items.some(x=>x.id===id),true);
  } finally { db.prepare('DELETE FROM listings WHERE id=?').run(id); }
});

test('public search rejects malformed maximum-owner filters instead of silently returning misleading empty results', async () => {
  for (const value of ['abc', '-1', '101', '1.5', 'Infinity']) {
    const response = await fetch(`${base}/api/listings?maxOwners=${encodeURIComponent(value)}`);
    assert.equal(response.status, 400, `invalid maxOwners value ${value} is rejected`);
    const payload = await response.json();
    assert.equal(payload.error, 'invalid_search_filter');
    assert.equal(payload.field, 'maxOwners');
  }
  for (const [field,value] of [['minPrice','-1'],['maxPrice','10000001'],['minYear','1979'],['maxYear','9999'],['minMileage','1000001'],['maxMileage','1.5']]) {
    const response = await fetch(`${base}/api/listings?${field}=${encodeURIComponent(value)}`);
    assert.equal(response.status, 400, `invalid ${field} value ${value} is rejected`);
    assert.equal((await response.json()).field, field);
  }
  for (const query of ['minPrice=100&maxPrice=50','minYear=2024&maxYear=2020','minMileage=90000&maxMileage=1000']) {
    const response = await fetch(`${base}/api/listings?${query}`);
    assert.equal(response.status, 400, `inverted range ${query} is rejected`);
  }
  const valid = await fetch(`${base}/api/listings?maxOwners=0&minPrice=0&maxPrice=0&minYear=1980&minMileage=0&maxMileage=0`);
  assert.equal(valid.status, 200, 'zero is a valid lower-bound or owner filter');
});
