import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, mkdir, writeFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { randomBytes, randomUUID, createHash } from 'node:crypto';

let server, db, base, temp;
before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-lifecycle-'));
  process.env.NODE_ENV = 'test'; process.env.ADMIN_TOKEN = 'test-admin-token';
  process.env.AUTOMARKET_DB = join(temp, 'test.sqlite'); process.env.AUTOMARKET_UPLOAD_DIR = join(temp, 'uploads');
  const mod = await import('../server.mjs'); server = mod.server; db = mod.db;
  server.listen(0, '127.0.0.1'); await once(server, 'listening'); base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { if (server?.listening) await new Promise(resolve => server.close(resolve)); if (temp) await rm(temp, { recursive: true, force: true }); });

test('editing a published listing atomically resubmits its details and seller disclosure', async () => {
  const userId = randomUUID(), listingId = randomUUID(), now = new Date().toISOString();
  const token = randomBytes(32).toString('base64url'), tokenHash = createHash('sha256').update(token).digest('hex');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(userId, 'Lifecycle Seller', `life-${userId}@example.test`, '0501234567', 'test-only', now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(tokenHash, userId, new Date(Date.now()+86400000).toISOString(), now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(listingId,'Toyota','Corolla',2022,99000,24000,1,'חיפה','רכב שמור עם תיעוד טיפולים מלא','0501234567',now,userId);
  const headers = { cookie: `am_session=${token}`, 'content-type': 'application/json' };
  const payload = { make:'Toyota',model:'Corolla',year:2022,price:97000,mileage:25000,owners:1,city:'חיפה',description:'רכב שמור עם תיעוד טיפולים מלא',phone:'0501234567',disclosure:{accident_history:'no',service_history:'full',test_until:'2027-06-30',known_faults:'שריטה קלה בדלת'} };
  try {
    const response = await fetch(`${base}/api/me/listings/${listingId}`, { method:'PUT', headers, body:JSON.stringify(payload) });
    assert.equal(response.status, 200); assert.equal((await response.json()).status, 'pending_review');
    assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(listingId).status, 'pending_review');
    assert.equal(db.prepare('SELECT price FROM listings WHERE id=?').get(listingId).price, 97000);
    assert.equal(db.prepare('SELECT known_faults FROM listing_disclosures WHERE listing_id=?').get(listingId).known_faults, 'שריטה קלה בדלת');
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM listing_activity WHERE listing_id=? AND action='listing_edited'").get(listingId).n, 1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM listing_activity WHERE listing_id=? AND action='price'").get(listingId).n, 1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM listing_review_history WHERE listing_id=? AND decision='resubmitted'").get(listingId).n, 1);
    const publicSearch = await fetch(`${base}/api/listings?q=Corolla`);
    assert.equal((await publicSearch.json()).items.some(x => x.id === listingId), false);
    const own = await fetch(`${base}/api/me/listings`, { headers });
    const ownItem = (await own.json()).items.find(x => x.id === listingId);
    assert.equal(ownItem.status, 'pending_review'); assert.equal(ownItem.disclosure.known_faults, 'שריטה קלה בדלת');
  } finally {
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId); db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId); db.prepare('DELETE FROM users WHERE id=?').run(userId);
  }
});


test('seller corrections stay private until admin republishes the resubmitted listing', async () => {
  const userId = randomUUID(), listingId = randomUUID(), now = new Date().toISOString();
  const token = randomBytes(32).toString('base64url'), tokenHash = createHash('sha256').update(token).digest('hex');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(userId, 'Correction Seller', `correction-${userId}@example.test`, '0501234567', 'test-only', now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(tokenHash, userId, new Date(Date.now()+86400000).toISOString(), now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,correction_reason,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'needs_changes',?,?,?)").run(listingId,'Honda','Civic',2021,85000,43000,1,'נתניה','רכב שמור, יש להוסיף פירוט טיפולים','0501234567','נא להוסיף פירוט טיפולים ולחדד את הצהרת התאונות.',now,userId);
  const headers = { cookie: `am_session=${token}`, 'content-type': 'application/json' };
  const payload = { make:'Honda',model:'Civic',year:2021,price:84000,mileage:43500,owners:1,city:'נתניה',description:'רכב שמור, טיפולים מתועדים, ללא תאונות לפי הצהרת המוכר',phone:'0501234567',disclosure:{accident_history:'none',service_history:'documented',test_until:'2027-05-31',known_faults:'אין פגמים ידועים לפי הצהרת המוכר'} };
  try {
    const before = await fetch(`${base}/api/listings?q=Civic`);
    assert.equal((await before.json()).items.some(x => x.id === listingId), false);
    const edit = await fetch(`${base}/api/me/listings/${listingId}`, { method:'PUT', headers, body:JSON.stringify(payload) });
    assert.equal(edit.status, 200); assert.equal((await edit.json()).status, 'pending_review');
    assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(listingId).status, 'pending_review');
    assert.equal(db.prepare('SELECT correction_reason FROM listings WHERE id=?').get(listingId).correction_reason, '');
    assert.equal(db.prepare('SELECT service_history FROM listing_disclosures WHERE listing_id=?').get(listingId).service_history, 'documented');
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM listing_review_history WHERE listing_id=? AND decision='resubmitted'").get(listingId).n, 1);
    const whilePending = await fetch(`${base}/api/listings?q=Civic`);
    assert.equal((await whilePending.json()).items.some(x => x.id === listingId), false);
    const approval = await fetch(`${base}/api/admin/listings/${listingId}/review`, { method:'POST', headers:{'content-type':'application/json','x-admin-token':'test-admin-token'}, body:JSON.stringify({decision:'publish'}) });
    assert.equal(approval.status, 200); assert.equal((await approval.json()).status, 'published');
    assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(listingId).status, 'published');
    const after = await fetch(`${base}/api/listings?q=Civic`);
    assert.equal((await after.json()).items.some(x => x.id === listingId), true);
    const history = db.prepare('SELECT decision FROM listing_review_history WHERE listing_id=? ORDER BY created_at').all(listingId).map(x => x.decision);
    assert.deepEqual(history, ['resubmitted','publish']);
  } finally {
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId); db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId); db.prepare('DELETE FROM users WHERE id=?').run(userId);
  }
});

test('seller status transitions are atomic and every return to market requires admin review', async () => {
  const userId = randomUUID(), listingId = randomUUID(), now = new Date().toISOString();
  const token = randomBytes(32).toString('base64url'), tokenHash = createHash('sha256').update(token).digest('hex');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(userId, 'Status Seller', `status-${userId}@example.test`, '0501234567', 'test-only', now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(tokenHash, userId, new Date(Date.now()+86400000).toISOString(), now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(listingId,'Mazda','3',2020,72000,60000,2,'נתניה','רכב שמור','0501234567',now,userId);
  const headers = { cookie:`am_session=${token}`, 'content-type':'application/json' };
  const act = async action => fetch(`${base}/api/me/listings/${listingId}/status`, { method:'PATCH', headers, body:JSON.stringify({action}) });
  try {
    let response = await act('pause'); assert.equal(response.status,200); assert.equal((await response.json()).status,'paused');
    response = await act('pause'); assert.equal(response.status,409);
    response = await act('resume'); assert.equal(response.status,200); assert.equal((await response.json()).status,'pending_review');
    let search = await fetch(`${base}/api/listings?q=Mazda`); assert.equal((await search.json()).items.some(x=>x.id===listingId),false);
    response = await fetch(`${base}/api/admin/listings/${listingId}/review`, { method:'POST', headers:{'content-type':'application/json','x-admin-token':'test-admin-token'}, body:JSON.stringify({decision:'publish'}) });
    assert.equal(response.status,200);
    response = await act('sold'); assert.equal(response.status,200); assert.equal((await response.json()).status,'sold');
    search = await fetch(`${base}/api/listings?q=Mazda`); assert.equal((await search.json()).items.some(x=>x.id===listingId),false);
    response = await act('reopen'); assert.equal(response.status,200); assert.equal((await response.json()).status,'pending_review');
    search = await fetch(`${base}/api/listings?q=Mazda`); assert.equal((await search.json()).items.some(x=>x.id===listingId),false);
    const events = db.prepare('SELECT old_value,new_value FROM listing_activity WHERE listing_id=? AND action=\'status\' ORDER BY created_at,id').all(listingId);
    assert.deepEqual(events.map(x=>[x.old_value,x.new_value]),[['published','paused'],['paused','pending_review'],['published','sold'],['sold','pending_review']]);
    const reviews = db.prepare('SELECT decision FROM listing_review_history WHERE listing_id=? ORDER BY created_at,id').all(listingId).map(x=>x.decision);
    assert.deepEqual(reviews,['resubmitted','publish','reopened']);
    assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(listingId).status,'pending_review');
  } finally {
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId); db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId); db.prepare('DELETE FROM users WHERE id=?').run(userId);
  }
});

test('seller deletion records the actual prior state and removes the listing from public and private workflows', async () => {
  const userId = randomUUID(), listingId = randomUUID(), imageId = randomUUID(), now = new Date().toISOString();
  const token = randomBytes(32).toString('base64url'), tokenHash = createHash('sha256').update(token).digest('hex');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(userId, 'Delete Lifecycle Seller', `delete-life-${userId}@example.test`, '0501234567', 'test-only', now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(tokenHash, userId, new Date(Date.now()+86400000).toISOString(), now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(listingId,'Kia','Niro',2023,112000,18000,1,'חיפה','מודעת בדיקה למחיקה','0501234567',now,userId);
  const headers = { cookie:`am_session=${token}` };
  const imageBytes = Buffer.alloc(128); Buffer.from([137,80,78,71,13,10,26,10]).copy(imageBytes);
  await mkdir(join(temp, 'uploads'), { recursive: true });
  await writeFile(join(temp, 'uploads', imageId + '.png'), imageBytes);
  db.prepare('INSERT INTO listing_images(id,listing_id,owner_id,mime,ext,size,created_at,content_hash,sort_order) VALUES(?,?,?,?,?,?,?,?,?)').run(imageId,listingId,userId,'image/png','.png',imageBytes.length,now,`delete-${imageId}`,0);
  try {
    await access(join(temp, 'uploads', imageId + '.png'));
    const before = await fetch(`${base}/api/listings?q=Niro`);
    assert.equal((await before.json()).items.some(x=>x.id===listingId), true);
    const deleted = await fetch(`${base}/api/me/listings/${listingId}`, { method:'DELETE', headers });
    assert.equal(deleted.status, 200); assert.equal((await deleted.json()).ok, true);
    assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(listingId).status, 'deleted');
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_images WHERE listing_id=?').get(listingId).n, 0);
    await assert.rejects(access(join(temp, 'uploads', imageId + '.png')), { code: 'ENOENT' }, 'physical image file is removed after committed listing deletion');
    const audit = db.prepare("SELECT old_value,new_value FROM listing_activity WHERE listing_id=? AND action='deleted'").get(listingId);
    assert.equal(audit.old_value, 'published'); assert.equal(audit.new_value, 'deleted');
    const after = await fetch(`${base}/api/listings?q=Niro`);
    assert.equal((await after.json()).items.some(x=>x.id===listingId), false);
    const repeated = await fetch(`${base}/api/me/listings/${listingId}`, { method:'DELETE', headers });
    assert.equal(repeated.status, 404);
    const privateDetail = await fetch(`${base}/api/me/listings/${listingId}`, { headers });
    assert.equal(privateDetail.status, 404);
  } finally {
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId); db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId); db.prepare('DELETE FROM users WHERE id=?').run(userId);
  }
});

test('public listing detail is available only after approval and exposes seller declarations without seller contact details', async () => {
  const userId = randomUUID(), listingId = randomUUID(), now = new Date().toISOString();
  const token = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
    .run(userId, 'Detail Acceptance Seller', `detail-${userId}@example.test`, '0501234567', 'test-only', now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(tokenHash, userId, new Date(Date.now() + 86400000).toISOString(), now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'pending_review',?,?)")
    .run(listingId, 'Skoda', 'Octavia', 2022, 104000, 31000, 1, 'חיפה', 'מודעה לבדיקת פרטי רכב', '0501234567', now, userId);
  db.prepare('INSERT INTO listing_disclosures(listing_id,accident_history,service_history,test_until,known_faults,declared_at) VALUES(?,?,?,?,?,?)')
    .run(listingId, 'unknown', 'documented', '2027-08-31', 'שריטה בפגוש לפי הצהרת המוכר', now);
  const sellerHeaders = { cookie: `am_session=${token}` };
  const detailUrl = `${base}/api/listings/${listingId}`;
  try {
    assert.equal((await fetch(detailUrl)).status, 404, 'pending listings are not visible in public detail');
    assert.equal((await fetch(detailUrl, { headers: sellerHeaders })).status, 404, 'seller access does not bypass publication review');

    const approval = await fetch(`${base}/api/admin/listings/${listingId}/review`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-admin-token': 'test-admin-token' },
      body: JSON.stringify({ decision: 'publish' })
    });
    assert.equal(approval.status, 200);

    const publicResponse = await fetch(detailUrl);
    assert.equal(publicResponse.status, 200);
    const publicItem = (await publicResponse.json()).item;
    assert.equal(publicItem.id, listingId);
    assert.equal(publicItem.seller_id, userId, 'the existing public seller-profile link remains supported');
    assert.equal(publicItem.is_own, 0);
    assert.equal('phone' in publicItem, false, 'seller phone is not exposed by the public detail API');
    assert.equal(publicItem.disclosure.source, 'seller_declaration');
    assert.equal(publicItem.disclosure.verified, false);
    assert.equal(publicItem.disclosure.service_history, 'documented');
    assert.equal(publicItem.disclosure.known_faults, 'שריטה בפגוש לפי הצהרת המוכר');
    assert.equal(publicItem.verification.status, 'not_verified');

    const searchResponse = await fetch(`${base}/api/listings?q=Octavia`);
    assert.equal(searchResponse.status, 200);
    const searchItem = (await searchResponse.json()).items.find(item => item.id === listingId);
    assert.ok(searchItem, 'the approved listing is available in public search');
    assert.equal(searchItem.seller_id, userId, 'public seller-profile identity remains available');
    assert.equal(
      Object.keys(searchItem).some(key => /phone|email|password|token/i.test(key)),
      false,
      'public search results never expose seller contact or authentication fields'
    );

    const ownerResponse = await fetch(detailUrl, { headers: sellerHeaders });
    assert.equal(ownerResponse.status, 200);
    assert.equal((await ownerResponse.json()).item.is_own, 1);

    db.prepare("UPDATE listings SET status='paused' WHERE id=?").run(listingId);
    assert.equal((await fetch(detailUrl)).status, 404, 'paused listings are removed from public detail');
    db.prepare("UPDATE listings SET status='deleted' WHERE id=?").run(listingId);
    assert.equal((await fetch(detailUrl)).status, 404, 'deleted listings are removed from public detail');
  } finally {
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM users WHERE id=?').run(userId);
  }
});
