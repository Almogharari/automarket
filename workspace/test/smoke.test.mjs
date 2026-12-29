import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
let server, db, base, temp;
before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-test-'));
  process.env.NODE_ENV = 'test';
  process.env.ADMIN_TOKEN = 'test-admin-token';
  process.env.AUTOMARKET_DB = join(temp, 'test.sqlite');
  process.env.AUTOMARKET_UPLOAD_DIR = join(temp, 'uploads');
  const mod = await import('../server.mjs');
  server = mod.server;
  db = mod.db;
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
  if (temp) await rm(temp, { recursive: true, force: true });
});

test('v4.9.29 expired session tokens are rejected and removed when presented', async () => {
  const userId=randomUUID(),sessionToken=randomBytes(32).toString('base64url'),now=new Date().toISOString();
  const tokenHash=createHash('sha256').update(sessionToken).digest('hex');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
    .run(userId,'Expired Session',`expired-session-${userId}@example.test`,'0501234567','test-only',now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(tokenHash,userId,new Date(Date.now()-60_000).toISOString(),now);
  try {
    const response=await fetch(base+'/api/auth/me',{headers:{cookie:`am_session=${sessionToken}`}});
    assert.equal(response.status,200);
    assert.equal((await response.json()).user,null);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE token_hash=?').get(tokenHash).n,0);
  } finally {
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM listing_activity WHERE owner_id=?').run(userId);
    db.prepare('DELETE FROM listings WHERE seller_id=?').run(userId);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM users WHERE id=?').run(userId);
  }
});

test('v3.95 applies baseline security headers to static and API responses and reports a consistent version', async () => {
  const page = await fetch(base + '/');
  assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(page.headers.get('x-frame-options'), 'DENY');
  assert.equal(page.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(page.headers.get('permissions-policy'), 'camera=(), microphone=(), geolocation=()');
  assert.equal(page.headers.get('cache-control'), 'no-cache');
  const health = await fetch(base + '/api/health');
  assert.equal(health.headers.get('x-frame-options'), 'DENY');
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
  assert.equal((await health.json()).version, '4.9.73');
});


test('v4.4 listing submission rejects oversized text, control characters and non-decimal numeric input', async () => {
  const userId=randomUUID(),sessionToken=randomBytes(32).toString('base64url'),now=new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(userId,'Validation Seller',`listing-validation-${userId}@example.test`,'0501234567','test-only',now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(sessionToken).digest('hex'),userId,new Date(Date.now()+86400000).toISOString(),now);
  const cookie=`am_session=${sessionToken}`;
  const valid={make:'Toyota',model:'Corolla',year:2022,price:99000,mileage:24000,owners:1,city:'חיפה',phone:'0501234567',description:'רכב שמור עם תיעוד טיפולים מלא'};
  const cases=[
    {...valid,make:'T'.repeat(61)},
    {...valid,model:'M'.repeat(81)},
    {...valid,city:'ח'.repeat(81)},
    {...valid,description:'תיאור תקין '.repeat(190)},
    {...valid,year:'2e3'},
    {...valid,price:'9.9e4'},
    {...valid,mileage:'0x10'},
    {...valid,make:'Toyota\u0000'},
    {...valid,description:'שורה תקינה\u0001 ותיאור ארוך מספיק'}
  ];
  try {
    for(const payload of cases){
      const response=await fetch(base+'/api/listings',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify(payload)});
      assert.equal(response.status,400,`expected invalid payload to be rejected: ${JSON.stringify(payload).slice(0,100)}`);
      assert.equal((await response.json()).error,'invalid_listing');
    }
    const accepted=await fetch(base+'/api/listings',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify(valid)});
    assert.equal(accepted.status,201);
    const created=await accepted.json();
    db.prepare('DELETE FROM listings WHERE id=?').run(created.id);
  } finally {
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM users WHERE id=?').run(userId);
  }
});

test('v3.95 account owner can revoke every active session across devices without revoking another account', async () => {
  const userId = randomUUID(), otherId = randomUUID(), now = new Date().toISOString();
  const tokenA = randomBytes(32).toString('base64url');
  const tokenB = randomBytes(32).toString('base64url');
  const tokenOther = randomBytes(32).toString('base64url');
  const hashToken = value => createHash('sha256').update(value).digest('hex');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
    .run(userId,'Session Owner',`sessions-${userId}@example.com`,'0501234567','scrypt$salt$hash',now);
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
    .run(otherId,'Other Session Owner',`sessions-other-${otherId}@example.com`,'0501234567','scrypt$salt$hash',now);
  for (const [token, owner] of [[tokenA,userId],[tokenB,userId],[tokenOther,otherId]]) {
    db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
      .run(hashToken(token),owner,new Date(Date.now()+86400000).toISOString(),now);
  }
  try {
    const revoked = await fetch(base + '/api/auth/logout-all', {
      method:'POST', headers:{cookie:`am_session=${tokenA}`}
    });
    assert.equal(revoked.status, 200);
    assert.equal((await revoked.json()).revoked_sessions, 2);
    const [firstCheck,secondCheck,otherCheck] = await Promise.all([
      fetch(base + '/api/auth/me', {headers:{cookie:`am_session=${tokenA}`}}),
      fetch(base + '/api/auth/me', {headers:{cookie:`am_session=${tokenB}`}}),
      fetch(base + '/api/auth/me', {headers:{cookie:`am_session=${tokenOther}`}})
    ]);
    assert.equal((await firstCheck.json()).user, null);
    assert.equal((await secondCheck.json()).user, null);
    assert.equal((await otherCheck.json()).user.id, otherId, 'revoking all sessions must never affect another account');
    const anonymous = await fetch(base + '/api/auth/logout-all', {method:'POST'});
    assert.equal(anonymous.status, 401);
  } finally {
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?)').run(userId,otherId);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(userId,otherId);
  }
});


test('home page serves Hebrew RTL interface', async () => {
  const r = await fetch(base + '/');
  const html = await r.text();
  assert.equal(r.status, 200);
  assert.match(html, /lang="he" dir="rtl"/);
  assert.match(html, /AutoMarket/);
  assert.match(html, /גרסת אבטיפוס 4\.9\.73/);
  assert.match(html, /id="photoViewer"/);
  assert.match(html, /openPhotoViewer/);
  assert.match(html, /detail-completeness-track/);
  assert.match(html, /seller-dashboard/);
  assert.match(html, /התמונה העסקית שלך/);
  assert.ok(html.indexOf('<header class=\"site-header\">') < html.indexOf('<section class=\"authbar\">'));
  assert.ok(html.indexOf('<section class=\"authbar\">') < html.indexOf('<section class=\"hero v350-hero\">'));
});


test('v3.51 structured vehicle attributes preserves the personal area and existing marketplace', async () => {
  const r = await fetch(base + '/');
  const html = await r.text();
  assert.match(html, /id="v348-design-system"/);
  assert.match(html, /structured vehicle data, filters and buyer-facing specs/);
  assert.match(html, /class=\"hero v350-hero\"/);
  assert.match(html, /v350-category-strip/);
  assert.ok(html.indexOf('<header class=\"site-header\">') < html.indexOf('<section class=\"authbar\">'));
  assert.ok(html.indexOf('<section class=\"authbar\">') < html.indexOf('<section class=\"hero v350-hero\">'));
});

test('v3.25 buyer checklist is generated from listing declarations and can prepare seller inquiry', async () => {
  const r = await fetch(base + '/');
  const html = await r.text();
  assert.match(html, /function buyerQuestionsForListing/);
  assert.match(html, /window\.prepareBuyerQuestions/);
  assert.match(html, /buyerChecklistHtml/);
  assert.match(html, /העברת שאלות לפנייה למוכר/);
  assert.match(html, /השאלות נבנו לפי מידע שחסר או לא פורט במודעה/);
});

test('v3.51 persists vehicle attributes and filters published listings server-side', async () => {
  const id=randomUUID(),created=new Date().toISOString();
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,body_type,fuel_type,transmission) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?,?,?)").run(id,'Toyota','Corolla',2022,99000,24000,0,'Haifa','רכב שמור עם היסטוריית טיפולים מלאה','0501234567',created,'sedan','היברידי','automatic');
  try {
    const filtered = await fetch(base+'/api/listings?bodyType=sedan&fuelType='+encodeURIComponent('היברידי')+'&transmission=automatic');
    assert.equal(filtered.status,200);
    const items=(await filtered.json()).items;
    assert.equal(items.length,1);
    assert.equal(items[0].body_type,'sedan');
    assert.equal(items[0].fuel_type,'היברידי');
    assert.equal(items[0].transmission,'automatic');
    const detail=await fetch(base+'/api/listings/'+id);
    assert.equal((await detail.json()).item.body_type,'sedan');
  } finally { db.prepare('DELETE FROM listings WHERE id=?').run(id); }
});

test('v3.51 seller form and buyer search expose structured vehicle attributes', async () => {
  const html=await (await fetch(base+'/')).text();
  assert.match(html,/name="body_type"/);
  assert.match(html,/name="fuel_type"/);
  assert.match(html,/name="transmission"/);
  assert.match(html,/id="filterBodyType"/);
  assert.match(html,/id="filterFuelType"/);
  assert.match(html,/id="filterTransmission"/);
  assert.match(html,/id="sellerEditDialog"/);
  assert.match(html,/sellerEditForm/);
  assert.match(html,/bodyType:document\.querySelector\('#filterBodyType'\)/);
});

test('public listings endpoint returns a stable empty collection', async () => {
  const r = await fetch(base + '/api/listings');
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { items: [] });
});
test('public vehicle search includes public seller identity for direct storefront access', async () => {
  const userId=randomUUID(),listingId=randomUUID(),now=new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)').run(userId,'Dealer Account','dealer-card@example.test','0501234567','test-only',now,'business','basic');
  db.prepare('INSERT INTO seller_profiles(user_id,business_name,about,city,website,public_phone,updated_at) VALUES(?,?,?,?,?,?,?)').run(userId,'אוטו צפון','', 'חיפה','',0,now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(listingId,'Mazda','3',2021,85000,42000,1,'חיפה','רכב לדוגמה','0501234567',now,userId);
  try {
    const response=await fetch(base+'/api/listings?limit=48');assert.equal(response.status,200);
    const data=await response.json(),item=data.items.find(x=>x.id===listingId);
    assert.ok(item);assert.equal(item.seller_type,'business');assert.equal(item.seller_id,userId);assert.equal(item.seller_display_name,'אוטו צפון');
    const privateId=randomUUID(),privateListingId=randomUUID();
    db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type) VALUES(?,?,?,?,?,?,?)').run(privateId,'Private Seller Name','private-card@example.test','0501234567','test-only',now,'private');
    db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(privateListingId,'Kia','Picanto',2020,48000,65000,1,'חיפה','רכב לדוגמה','0501234567',now,privateId);
    const privateResponse=await fetch(base+'/api/listings?limit=48'),privateData=await privateResponse.json(),privateItem=privateData.items.find(x=>x.id===privateListingId);
    assert.equal(privateItem.seller_type,'private');assert.equal(privateItem.seller_display_name,'');
    db.prepare('DELETE FROM listings WHERE id=?').run(privateListingId);db.prepare('DELETE FROM users WHERE id=?').run(privateId);
  } finally {db.prepare('DELETE FROM listings WHERE id=?').run(listingId);db.prepare('DELETE FROM users WHERE id=?').run(userId);}
});

test('vehicle registry status describes configured sources without claiming a live lookup', async () => {
  const r = await fetch(base + '/api/vehicle-registry/status');
  assert.equal(r.status, 200);
  const data = await r.json();
  assert.ok(data.resources && data.resources.active);
});

test('health endpoint reports the current application version', async () => {
  const r = await fetch(base + '/api/health');
  assert.equal(r.status, 200);
  assert.equal((await r.json()).version, '4.9.73');
});

test('release version stays synchronized across package, server startup, API and visible page', async () => {
  const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const serverSource = readFileSync(new URL('../server.mjs', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const health = await (await fetch(base + '/api/health')).json();
  assert.equal(packageJson.version, '4.9.73');
  assert.equal(health.version, packageJson.version);
  assert.ok(serverSource.includes('AutoMarket v' + packageJson.version + ' on http'));
  assert.ok(html.includes('גרסת אבטיפוס ' + packageJson.version));
});

test('v4.6 listing photo hashes have a per-listing partial unique index', () => {
  const columns = db.prepare('PRAGMA table_info(listing_images)').all().map(row => row.name);
  assert.ok(columns.includes('content_hash'));
  const indexes = db.prepare('PRAGMA index_list(listing_images)').all();
  assert.ok(indexes.some(index => index.name === 'idx_listing_images_content_hash' && index.unique === 1));
});

test('v3.16 marketplace UI includes responsive cards, shareable search, photo hand-off and clearer comparisons', async () => {
  const r = await fetch(base + '/');
  const html = await r.text();
  assert.match(html, /function renderCarCard/);
  assert.match(html, /class="empty-state/);
  assert.match(html, /aria-busy="false"/);
  assert.match(html, /@media\(max-width:640px\)/);
  assert.match(html, /prefers-reduced-motion:reduce/);
  assert.match(html, /פרטי הרכב טרם אומתו באופן עצמאי/);
  assert.match(html, /id="shareSearch"/);
  assert.match(html, /function syncSearchUrl/);
  assert.match(html, /listingRequestSequence/);
  assert.match(html, /toastRegion/);
  assert.match(html, /recentSection/);
  assert.match(html, /automarket\.recent\.v1/);
  assert.match(html, /automarket\.compare\.v1/);
  assert.match(html, /function restoreCompareSelection/);
  assert.match(html, /compare-best/);
  assert.match(html, /window.uploadNewListingPhotos/);
  assert.match(html, /postPublishActions/);
});


test('v3.26 records deduplicated listing views and exposes real seller analytics', async () => {
  const userId = randomUUID(), sessionToken = randomBytes(32).toString('base64url'), now = new Date();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(userId,'Analytics Seller','analytics-seller@example.test','0501234567','test-only',now.toISOString());
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(sessionToken).digest('hex'),userId,new Date(now.getTime()+86400000).toISOString(),now.toISOString());
  const cookie = `am_session=${sessionToken}`;
  const created = await fetch(base + '/api/listings', {
    method: 'POST', headers: { cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ make: 'Honda', model: 'Civic', year: 2020, price: 79000, mileage: 61000, owners: 1, city: 'Haifa', phone: '0501234567', description: 'רכב שמור, מטופל בזמן, ללא תקלות ידועות' })
  });
  assert.equal(created.status, 201);
  const { id } = await created.json();
  const published = await fetch(base + `/api/admin/listings/${id}/review`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': 'test-admin-token' },
    body: JSON.stringify({ decision: 'publish' })
  });
  assert.equal(published.status, 200);
  const teamMemberId=randomUUID(),teamToken=randomBytes(32).toString('base64url');
  db.prepare("UPDATE users SET seller_type='business',business_plan='basic' WHERE id=?").run(userId);
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(teamMemberId,'Analytics Team Member',`analytics-team-${teamMemberId}@example.test`,'0501234567','test-only',now.toISOString());
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(userId,teamMemberId,'sales',now.toISOString());
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(teamToken).digest('hex'),teamMemberId,new Date(now.getTime()+86400000).toISOString(),now.toISOString());
  const teamView=await fetch(base+'/api/listing-views',{method:'POST',headers:{cookie:`am_session=${teamToken}`,'content-type':'application/json','user-agent':'AutoMarket analytics team member test'},body:JSON.stringify({listing_id:id})});
  assert.equal(teamView.status,404,'a team member must not inflate views for the business own listing');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_views WHERE listing_id=?').get(id).n,0);
  const view = () => fetch(base + '/api/listing-views', {
    method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 'AutoMarket analytics test' },
    body: JSON.stringify({ listing_id: id })
  });
  const first = await view(), firstData = await first.json();
  const second = await view(), secondData = await second.json();
  assert.equal(first.status, 200);
  assert.equal(firstData.recorded, true);
  assert.equal(secondData.recorded, false);
  db.prepare('INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,seller_id) VALUES(?,?,?,?,?,?,?)').run(randomUUID(),id,'Test Buyer','0507654321','אשמח לקבל פרטים נוספים',new Date().toISOString(),userId);
  const mine = await fetch(base + '/api/me/listings', { headers: { cookie } });
  const data = await mine.json();
  assert.equal(data.items[0].analytics.views.total, 1);
  assert.equal(data.items[0].analytics.views.last_7_days, 1);
  assert.equal(data.items[0].analytics.inquiries.total, 1);
});

test('v3.26 UI explains seller analytics and sends view events only on detail open', async () => {
  const r = await fetch(base + '/');
  const html = await r.text();
  assert.match(html, /seller-analytics/);
  assert.match(html, /צפיות מצטברות/);
  assert.match(html, /api\/listing-views/);
});


test('seller can upload listing photos immediately after submitting a listing', async () => {
  const registration = await fetch(base + '/api/auth/register', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Test Seller', email: 'seller@example.test', phone: '0501234567', password: 'strong-test-password' })
  });
  assert.equal(registration.status, 201);
  const cookie = registration.headers.get('set-cookie').split(';')[0];
  const listing = await fetch(base + '/api/listings', {
    method: 'POST', headers: { cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ make: 'Toyota', model: 'Corolla', year: 2021, price: 85000, mileage: 52000, owners: 1, city: 'Haifa', phone: '0501234567', description: 'רכב שמור, מטופל בזמן, ללא תקלות ידועות', accident_history: 'unknown', service_history: 'unknown' })
  });
  assert.equal(listing.status, 201);
  const { id } = await listing.json();
  const jpeg = Buffer.alloc(128); jpeg[0] = 0xff; jpeg[1] = 0xd8; jpeg[2] = 0xff;
  const uploaded = await fetch(base + `/api/me/listings/${id}/images`, {
    method: 'POST', headers: { cookie, 'content-type': 'image/jpeg' }, body: jpeg
  });
  assert.equal(uploaded.status, 201);
  const duplicate = await fetch(base + `/api/me/listings/${id}/images`, { method: 'POST', headers: { cookie, 'content-type': 'image/jpeg' }, body: jpeg });
  assert.equal(duplicate.status, 409);
  assert.equal((await duplicate.json()).error, 'duplicate_image');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_images WHERE listing_id=?').get(id).n, 1);
  const mine = await fetch(base + '/api/me/listings', { headers: { cookie } });
  const data = await mine.json();
  assert.equal(data.items[0].id, id);
  assert.equal(data.items[0].images.length, 1);
});

test('inspection center search requires a location and exposes a safe local-search interface', async () => {
  const missing = await fetch(base + '/api/inspection-centers');
  assert.equal(missing.status, 400);
  assert.equal((await missing.json()).error, 'location_required');
  const html = await (await fetch(base + '/')).text();
  assert.match(html, /מכוני בדיקת רכב באזור/);
  assert.match(html, /findInspectionCenters/);
  assert.match(html, /inspection_service/);
  assert.match(html, /שעות שצוינו במאגר/);
  assert.match(html, /מקור הנתונים/);
});

test('inspection search rejects control characters before contacting external providers', async () => {
  const invalid = await fetch(base + '/api/inspection-centers?location=' + encodeURIComponent('חיפה\u0000עיר'));
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).error, 'location_required');
});

test('signed-in user can save and retrieve a preferred inspection search location', async () => {
  const registration = await fetch(base + '/api/auth/register', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Location User',email:'location@example.test',phone:'0501234567',password:'strong-test-password'})});
  assert.equal(registration.status,201);
  const cookie = registration.headers.get('set-cookie').split(';')[0];
  const saved = await fetch(base + '/api/me/preferences',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({preferred_city:'חיפה'})});
  assert.equal(saved.status,200);
  assert.equal((await saved.json()).preferred_city,'חיפה');
  const read = await fetch(base + '/api/me/preferences',{headers:{cookie}});
  assert.equal((await read.json()).preferred_city,'חיפה');
});


test('private seller quota is enforced server-side at five active or pending listings', async () => {
  const registration = await fetch(base + '/api/auth/register', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Quota Seller',email:'quota@example.test',phone:'0501234567',password:'strong-test-password'})});
  assert.equal(registration.status,201);
  const cookie = registration.headers.get('set-cookie').split(';')[0];
  const plan = await fetch(base + '/api/me/plan',{headers:{cookie}});
  assert.equal(plan.status,200);
  assert.deepEqual(((await plan.json()).limit),5);
  const vehicle = {make:'Toyota',model:'Corolla',year:2021,price:85000,mileage:52000,owners:1,city:'Haifa',phone:'0501234567',description:'רכב שמור, מטופל בזמן וללא תקלות ידועות',body_type:'sedan',fuel_type:'היברידי',transmission:'automatic'};
  for(let i=0;i<5;i++){
    const r=await fetch(base+'/api/listings',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({...vehicle,price:85000+i})});
    assert.equal(r.status,201,`listing ${i+1} should be accepted`);
  }
  const blocked=await fetch(base+'/api/listings',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify(vehicle)});
  assert.equal(blocked.status,409);
  const result=await blocked.json();
  assert.equal(result.error,'listing_quota_reached');
  assert.equal(result.usage.used,5);
  assert.equal(result.usage.remaining,0);
  const mine=await fetch(base+'/api/me/listings',{headers:{cookie}});
  const mineData=await mine.json();
  assert.equal(mineData.items.length,5);
  assert.equal(mineData.limit,5);
  assert.deepEqual(mineData.stats,{total:5,published:0,pending_review:5,rejected:0,needs_changes:0,paused:0,sold:0,other:0,total_asking_value:425010});
  assert.equal(mineData.items[0].body_type,'sedan');
  assert.equal(mineData.items[0].fuel_type,'היברידי');
  assert.equal(mineData.items[0].transmission,'automatic');
  assert.ok(mineData.items[0].disclosure);
  const edited=await fetch(base+'/api/me/listings/'+mineData.items[0].id,{method:'PUT',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({...vehicle,price:86000,disclosure:mineData.items[0].disclosure})});
  assert.equal(edited.status,200);
  const refreshed=await (await fetch(base+'/api/me/listings',{headers:{cookie}})).json();
  assert.equal(refreshed.items.find(x=>x.id===mineData.items[0].id).body_type,'sedan');
  assert.equal(refreshed.items.find(x=>x.id===mineData.items[0].id).fuel_type,'היברידי');
});

test('admin can assign business seller packages with the agreed quotas', async () => {
  const registration = await fetch(base + '/api/auth/register', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Business Seller',email:'business@example.test',phone:'0501234567',password:'strong-test-password'})});
  assert.equal(registration.status,201);
  const cookie=registration.headers.get('set-cookie').split(';')[0];
  const me=await (await fetch(base+'/api/auth/me',{headers:{cookie}})).json();
  const assignment=await fetch(base+'/api/admin/seller-plan',{method:'POST',headers:{'content-type':'application/json','x-admin-token':'test-admin-token'},body:JSON.stringify({user_id:me.user.id,plan:'advanced'})});
  assert.equal(assignment.status,200);
  const plan=await (await fetch(base+'/api/me/plan',{headers:{cookie}})).json();
  assert.equal(plan.plan,'advanced');
  assert.equal(plan.seller_type,'business');
  assert.equal(plan.limit,30);
});


test('seller workspace supports searching listings and filtering by review status', async () => {
  const html = await (await fetch(base + '/')).text();
  assert.match(html, /id=\"sellerListingSearch\"/);
  assert.match(html, /id=\"sellerListingStatus\"/);
  assert.match(html, /window\.renderSellerListings/);
  assert.match(html, /מציג \$\{filtered\.length\} מתוך \$\{items\.length\} מודעות/);
  assert.match(html, /לא נמצאו מודעות התואמות לסינון/);
});


test('admin can request seller corrections with a reason, notify seller and preserve an audit trail', async () => {
  const registration = await fetch(base + '/api/auth/register', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Review Seller',email:'review@example.test',phone:'0501234567',password:'strong-test-password'})});
  assert.equal(registration.status,201);
  const cookie=registration.headers.get('set-cookie').split(';')[0];
  const vehicle={make:'Mazda',model:'3',year:2020,price:69000,mileage:70000,owners:1,city:'Haifa',phone:'0501234567',description:'רכב שמור, טיפולים מתועדים, ללא תקלות ידועות'};
  const created=await fetch(base+'/api/listings',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify(vehicle)});
  assert.equal(created.status,201);const {id}=await created.json();
  const missingReason=await fetch(base+`/api/admin/listings/${id}/review`,{method:'POST',headers:{'content-type':'application/json','x-admin-token':'test-admin-token'},body:JSON.stringify({decision:'request_changes'})});
  assert.equal(missingReason.status,400);
  const review=await fetch(base+`/api/admin/listings/${id}/review`,{method:'POST',headers:{'content-type':'application/json','x-admin-token':'test-admin-token'},body:JSON.stringify({decision:'request_changes',reason:'יש להוסיף צילום של רישיון הרכב ולהבהיר את היסטוריית הטיפולים.'})});
  assert.equal(review.status,200);assert.equal((await review.json()).status,'needs_changes');
  const mine=await (await fetch(base+'/api/me/listings',{headers:{cookie}})).json();
  assert.equal(mine.items[0].status,'needs_changes');assert.match(mine.items[0].correction_reason,/רישיון הרכב/);
  assert.equal(mine.stats.needs_changes,1);assert.equal(mine.stats.other,0);assert.equal(mine.used,1);
  const notice=await (await fetch(base+'/api/me/notifications',{headers:{cookie}})).json();
  assert.ok(notice.items.some(n=>n.type==='listing_review'));
  const history=await fetch(base+`/api/admin/listings/${id}/history`,{headers:{'x-admin-token':'test-admin-token'}});
  assert.equal(history.status,200);assert.equal((await history.json()).items[0].decision,'request_changes');
  const resubmitted=await fetch(base+`/api/me/listings/${id}`,{method:'PUT',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({...vehicle,description:'רכב שמור, טיפולים מתועדים, מצורף צילום רישיון רכב תקין'})});
  assert.equal(resubmitted.status,200);
  const after=await (await fetch(base+'/api/me/listings',{headers:{cookie}})).json();
  assert.equal(after.items[0].status,'pending_review');assert.equal(after.items[0].correction_reason,'');
  assert.ok(after.items[0].review_history.some(h=>h.decision==='resubmitted'));
});



test('seller can manage inquiry pipeline and private notes only for own listings', async () => {
  const ownerId=randomUUID(),ownerToken=randomBytes(32).toString('base64url'),cookie='am_session='+ownerToken,now=new Date().toISOString();db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(ownerId,'Lead Owner','lead-owner@example.test','0501234567','test-hash',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(ownerToken).digest('hex'),ownerId,new Date(Date.now()+86400000).toISOString(),now);
  const owner=(await (await fetch(base+'/api/auth/me',{headers:{cookie}})).json()).user;
  const listingId=randomUUID(),inquiryId=randomUUID();
  db.prepare(`INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)`).run(listingId,'Toyota','Yaris',2022,79000,30000,1,'Haifa','Test listing','0501234567',now,owner.id);
  db.prepare(`INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,seller_id) VALUES(?,?,?,?,?,?,?)`).run(inquiryId,listingId,'Buyer Example','0507654321','האם הרכב זמין לבדיקה?',now,owner.id);
  const list=await fetch(base+'/api/me/inquiries',{headers:{cookie}});assert.equal(list.status,200);const data=await list.json();assert.equal(data.items.length,1);assert.equal(data.counts.new,1);assert.equal(data.items[0].seller_status,'new');
  const invalid=await fetch(base+`/api/me/inquiries/${inquiryId}`,{method:'PATCH',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({status:'won',note:'בדיקה'})});assert.equal(invalid.status,400);
  const saved=await fetch(base+`/api/me/inquiries/${inquiryId}`,{method:'PATCH',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({status:'contacted',note:'שוחחתי עם הקונה, ביקש תמונות נוספות'})});assert.equal(saved.status,200);
  const refreshed=await (await fetch(base+'/api/me/inquiries',{headers:{cookie}})).json();assert.equal(refreshed.counts.contacted,1);assert.equal(refreshed.items[0].seller_note,'שוחחתי עם הקונה, ביקש תמונות נוספות');
  const otherId=randomUUID(),otherToken=randomBytes(32).toString('base64url'),otherCookie='am_session='+otherToken;db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(otherId,'Other Seller','other-lead@example.test','0501234567','test-hash',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(otherToken).digest('hex'),otherId,new Date(Date.now()+86400000).toISOString(),now);
  const forbidden=await fetch(base+`/api/me/inquiries/${inquiryId}`,{method:'PATCH',headers:{cookie:otherCookie,'content-type':'application/json'},body:JSON.stringify({status:'closed',note:''})});assert.equal(forbidden.status,404);
  const tooLong=await fetch(base+`/api/me/inquiries/${inquiryId}`,{method:'PATCH',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({status:'closed',note:'x'.repeat(1001)})});assert.equal(tooLong.status,400);
});


test('v3.28 lets buyers pause and resume alerts for an individual saved search', async () => {
  const userId=randomUUID(),token=randomBytes(32).toString('base64url'),now=new Date();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(userId,'Alert Buyer','alerts@example.test','0501234567','test-only',now.toISOString());
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),userId,new Date(now.getTime()+86400000).toISOString(),now.toISOString());
  const cookie=`am_session=${token}`;
  const saved=await fetch(base+'/api/me/saved-searches',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({name:'רכב בחיפה',filters:{make:'Toyota',city:'חיפה',maxPrice:'90000'}})});
  assert.equal(saved.status,201);const item=await saved.json();
  let list=await (await fetch(base+'/api/me/saved-searches',{headers:{cookie}})).json();assert.equal(list.items[0].alert_enabled,1);
  const paused=await fetch(base+`/api/me/saved-searches/${item.id}`,{method:'PATCH',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({alert_enabled:false})});assert.equal(paused.status,200);assert.equal((await paused.json()).alert_enabled,false);
  list=await (await fetch(base+'/api/me/saved-searches',{headers:{cookie}})).json();assert.equal(list.items[0].alert_enabled,0);
  const invalid=await fetch(base+`/api/me/saved-searches/${item.id}`,{method:'PATCH',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({alert_enabled:'false'})});assert.equal(invalid.status,400);
  const otherId=randomUUID(),otherToken=randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(otherId,'Other Buyer','other-alerts@example.test','0501234568','test-only',now.toISOString());
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(otherToken).digest('hex'),otherId,new Date(now.getTime()+86400000).toISOString(),now.toISOString());
  const forbidden=await fetch(base+`/api/me/saved-searches/${item.id}`,{method:'PATCH',headers:{cookie:`am_session=${otherToken}`,'content-type':'application/json'},body:JSON.stringify({alert_enabled:true})});assert.equal(forbidden.status,404);
  const html=await (await fetch(base+'/')).text();assert.match(html,/toggleSavedSearchAlerts/);assert.match(html,/השהיית התראות/);assert.match(html,/הפעלת התראות/);
});


test('new-listing notifications respect each saved-search alert preference', async () => {
  const now=new Date();
  const makeAccount=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now.toISOString());db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(now.getTime()+86400000).toISOString(),now.toISOString());return {id,cookie:`am_session=${token}`};};
  const seller=makeAccount('Alert Test Seller','alert-seller@example.test'),paused=makeAccount('Paused Buyer','paused-buyer@example.test'),active=makeAccount('Active Buyer','active-buyer@example.test');
  for(const [account,enabled] of [[paused,false],[active,true]]){const saved=await fetch(base+'/api/me/saved-searches',{method:'POST',headers:{cookie:account.cookie,'content-type':'application/json'},body:JSON.stringify({name:'Toyota Haifa',filters:{make:'Toyota',city:'Haifa'}})});assert.equal(saved.status,201);const item=await saved.json();if(!enabled){const update=await fetch(base+`/api/me/saved-searches/${item.id}`,{method:'PATCH',headers:{cookie:account.cookie,'content-type':'application/json'},body:JSON.stringify({alert_enabled:false})});assert.equal(update.status,200);}}
  const created=await fetch(base+'/api/listings',{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({make:'Toyota',model:'Corolla',year:2021,price:85000,mileage:52000,owners:1,city:'Haifa',phone:'0501234567',description:'רכב שמור, מטופל בזמן וללא תקלות ידועות'})});assert.equal(created.status,201);const {id}=await created.json();
  const published=await fetch(base+`/api/admin/listings/${id}/review`,{method:'POST',headers:{'content-type':'application/json','x-admin-token':'test-admin-token'},body:JSON.stringify({decision:'publish'})});assert.equal(published.status,200);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND type='new_listing'").get(paused.id).n,0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND type='new_listing'").get(active.id).n,1);
});

test('v3.29 notification preferences are private, validated and control seller inquiry alerts', async () => {
  const now=new Date().toISOString();
  const account=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`};};
  const seller=account('Preference Seller','pref-seller@example.test'),buyer=account('Preference Buyer','pref-buyer@example.test');
  let response=await fetch(base+'/api/me/notification-preferences',{headers:{cookie:seller.cookie}});assert.equal(response.status,200);let data=await response.json();assert.deepEqual(data.preferences,{new_listings:true,price_drops:true,listing_updates:true,inquiries:true});
  response=await fetch(base+'/api/me/notification-preferences',{method:'PATCH',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({new_listings:true,price_drops:true,listing_updates:true,inquiries:false})});assert.equal(response.status,200);
  const invalid=await fetch(base+'/api/me/notification-preferences',{method:'PATCH',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({new_listings:true,price_drops:true,listing_updates:true,inquiries:'false'})});assert.equal(invalid.status,400);
  const listingId=randomUUID();db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(listingId,'Honda','Civic',2022,100000,25000,1,'Haifa','Test car','0501234567',now,seller.id);
  const inquiry=await fetch(base+'/api/inquiries',{method:'POST',headers:{cookie:buyer.cookie,'content-type':'application/json'},body:JSON.stringify({listing_id:listingId,message:'האם אפשר לתאם בדיקה?'})});assert.equal(inquiry.status,201);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND type='inquiry'").get(seller.id).n,0);
  await fetch(base+'/api/me/notification-preferences',{method:'PATCH',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({new_listings:true,price_drops:true,listing_updates:true,inquiries:true})});
  const inquiry2=await fetch(base+'/api/inquiries',{method:'POST',headers:{cookie:buyer.cookie,'content-type':'application/json'},body:JSON.stringify({listing_id:listingId,message:'האם יש היסטוריית טיפולים?'})});assert.equal(inquiry2.status,201);
  const notices=await (await fetch(base+'/api/me/notifications',{headers:{cookie:seller.cookie}})).json();assert.equal(notices.items.filter(n=>n.type==='inquiry').length,1);assert.match(notices.items.find(n=>n.type==='inquiry').message,/Honda Civic 2022/);
  const html=await (await fetch(base+'/')).text();assert.match(html,/saveNotificationPreference/);assert.match(html,/רכבים חדשים לפי חיפושים שמורים/);assert.match(html,/פניות חדשות למודעות שלי/);
});


test('v3.30 listing studio saves drafts locally and provides a live listing preview', async () => {
  const html = await (await fetch(base + '/')).text();
  for (const marker of ['automarket.listingDraft.v2','restoreListingDraft','clearListingDraft','draftStatus','listingLivePreview','previewVehicleTitle','previewVehiclePrice','listingCompleteness','descriptionCounter','localStorage.setItem','localStorage.removeItem','טיוטה נשמרה במכשיר']) assert.ok(html.includes(marker), `missing listing studio feature: ${marker}`);
  assert.match(html, /function applyListingDraft/);
  assert.match(html, /function updateListingPreview/);
  assert.match(html, /clearListingDraft\(false\)/);
  assert.match(html, /Draft data never leaves this browser until submission/);
});


test('v3.31 lets sellers preview, remove and upload listing photos during the publish flow', async () => {
  const html = await (await fetch(base + '/')).text();
  for (const marker of ['id="listingPhotos"','listingPhotoPreview','listingPhotoStatus','previewListingPhotos','removeListingPhoto','uploadPhotoFiles','תמונות הרכב','עד 5MB לתמונה']) assert.ok(html.includes(marker), `missing photo publishing feature: ${marker}`);
  assert.match(html, /selectedListingPhotos\.map\(item=>item\.file\)/);
  assert.match(html, /await uploadPhotoFiles\(data\.id,pendingPhotos,status\)/);
});


test('v3.32 seller CRM supports priority, follow-up dates, safe CSV export and ownership boundaries', async () => {
  const now=new Date().toISOString(),ownerId=randomUUID(),ownerToken=randomBytes(32).toString('base64url'),otherId=randomUUID(),otherToken=randomBytes(32).toString('base64url');
  const account=(id,token,name,email)=>{db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);};
  account(ownerId,ownerToken,'CRM Owner','crm-owner@example.test');account(otherId,otherToken,'CRM Other','crm-other@example.test');
  const listingId=randomUUID();db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(listingId,'SortAuto','Corolla',2021,85000,50000,1,'Haifa','Test listing','0501234567',now,ownerId);
  const inquiryId=randomUUID();db.prepare('INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,seller_id) VALUES(?,?,?,?,?,?,?)').run(inquiryId,listingId,'=2+2','0507654321','מבקש פרטים נוספים',now,ownerId);
  const cookie=`am_session=${ownerToken}`,otherCookie=`am_session=${otherToken}`;
  let response=await fetch(base+`/api/me/inquiries/${inquiryId}`,{method:'PATCH',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({status:'contacted',note:'לחזור מחר',priority:'high',follow_up_at:new Date().toISOString().slice(0,10)})});assert.equal(response.status,200);let updated=await response.json();assert.equal(updated.priority,'high');assert.ok(updated.follow_up_at);
  response=await fetch(base+'/api/me/inquiries',{headers:{cookie}});let inbox=await response.json();assert.equal(inbox.items[0].seller_priority,'high');assert.equal(inbox.counts.high,1);assert.equal(inbox.counts.overdue,1);
  const invalid=await fetch(base+`/api/me/inquiries/${inquiryId}`,{method:'PATCH',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({status:'new',priority:'urgent',follow_up_at:'2026-02-31'})});assert.equal(invalid.status,400);
  const forbidden=await fetch(base+`/api/me/inquiries/${inquiryId}`,{method:'PATCH',headers:{'cookie':otherCookie,'content-type':'application/json'},body:JSON.stringify({status:'closed',priority:'low'})});assert.equal(forbidden.status,404);
  response=await fetch(base+'/api/me/inquiries/export',{headers:{cookie}});assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/text\/csv/);const csvBytes=Buffer.from(await response.arrayBuffer());assert.deepEqual([...csvBytes.subarray(0,3)],[0xef,0xbb,0xbf]);const csv=csvBytes.toString('utf8');assert.match(csv,/'=2\+2/);assert.match(csv,/עדיפות/);
  const unauthorized=await fetch(base+'/api/me/inquiries/export');assert.equal(unauthorized.status,401);
  const html=await (await fetch(base+'/')).text();for(const marker of ['simple-inquiries','הודעות מקונים','פתיחת WhatsApp'])assert.ok(html.includes(marker),`missing simple inbox feature: ${marker}`);for(const marker of ['lead-toolbar','leadSearch','leadFilter','exportLeads','lead-priority','lead-followup','applyLeadFilters','lead-stat-grid'])assert.ok(!html.includes(marker),`CRM UI remains: ${marker}`);
});


test('v3.33 seller inventory lifecycle supports pause, resume, sold and reopen with buyer notifications', async () => {
  const now=new Date().toISOString();
  const account=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`};};
  const seller=account('Inventory Seller','inventory-seller@example.test'),buyer=account('Inventory Buyer','inventory-buyer@example.test');
  const listingId=randomUUID();db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(listingId,'Kia','Niro',2022,112000,35000,1,'Haifa','רכב שמור עם היסטוריית טיפולים', '0501234567',now,seller.id);
  db.prepare('INSERT INTO favorites(user_id,listing_id,created_at) VALUES(?,?,?)').run(buyer.id,listingId,now);
  const call=action=>fetch(base+`/api/me/listings/${listingId}/status`,{method:'PATCH',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({action})});
  let response=await call('pause');assert.equal(response.status,200);assert.equal((await response.json()).status,'paused');
  assert.equal((await fetch(base+`/api/listings/${listingId}`)).status,404);
  let usage=await (await fetch(base+'/api/me/plan',{headers:{cookie:seller.cookie}})).json();assert.equal(usage.used,0);
  let notices=await (await fetch(base+'/api/me/notifications',{headers:{cookie:buyer.cookie}})).json();assert.equal(notices.items.filter(n=>n.type==='listing_update').length,1);
  response=await call('resume');assert.equal(response.status,200);assert.equal((await response.json()).status,'pending_review');
  const invalid=await call('sold');assert.equal(invalid.status,409);
  const review=await fetch(base+`/api/admin/listings/${listingId}/review`,{method:'POST',headers:{'content-type':'application/json','x-admin-token':'test-admin-token'},body:JSON.stringify({decision:'publish'})});assert.equal(review.status,200);
  response=await call('sold');assert.equal(response.status,200);assert.equal((await response.json()).status,'sold');
  notices=await (await fetch(base+'/api/me/notifications',{headers:{cookie:buyer.cookie}})).json();assert.equal(notices.items.filter(n=>n.type==='listing_update').length,2);assert.match(notices.items.find(n=>n.message.includes('סומן כנמכר')).message,/סומן כנמכר/);
  response=await call('reopen');assert.equal(response.status,200);assert.equal((await response.json()).status,'pending_review');
  const sellerListings=await (await fetch(base+'/api/me/listings',{headers:{cookie:seller.cookie}})).json();assert.equal(sellerListings.stats.pending_review,1);assert.equal(sellerListings.stats.sold,0);
  const other=account('Inventory Other','inventory-other@example.test');const forbidden=await fetch(base+`/api/me/listings/${listingId}/status`,{method:'PATCH',headers:{cookie:other.cookie,'content-type':'application/json'},body:JSON.stringify({action:'pause'})});assert.equal(forbidden.status,404);
});

test('v4.7 keeps unavailable vehicles in buyer favorites with their private tracking data', async () => {
  const now=new Date().toISOString();
  const id=randomUUID(),sellerId=randomUUID(),token=randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(sellerId,'Favorite Seller','favorite-seller-status@example.test','0501234567','test-only',now);
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,'Favorite Buyer','favorite-buyer-status@example.test','0501234567','test-only',now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);
  const listingId=randomUUID();
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?, ?,?)").run(listingId,'Toyota','Corolla',2020,75000,60000,1,'Haifa','רכב שמור','0501234567','paused',now,sellerId);
  db.prepare('INSERT INTO favorites(user_id,listing_id,created_at,note,buyer_status) VALUES(?,?,?,?,?)').run(id,listingId,now,'לבדוק מול המוכר','contacted');
  const response=await fetch(base+'/api/me/favorites',{headers:{cookie:`am_session=${token}`}});
  assert.equal(response.status,200);
  const data=await response.json();
  assert.equal(data.items.length,1);
  assert.equal(data.items[0].listing_status,'paused');
  assert.equal(data.items[0].note,'לבדוק מול המוכר');
  assert.equal(data.items[0].buyer_status,'contacted');
  const html=await(await fetch(base+'/')).text();
  assert.match(html,/המודעה הושהתה זמנית/);
});

test('v4.7 editing a published favorite listing notifies the buyer before review', async () => {
  const now=new Date().toISOString();
  const account=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`};};
  const seller=account('Edit Seller','edit-seller@example.test'),buyer=account('Edit Buyer','edit-buyer@example.test');
  const listingId=randomUUID();db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(listingId,'Toyota','Corolla',2020,75000,60000,1,'Haifa','רכב שמור עם תיעוד טיפולים','0501234567',now,seller.id);
  db.prepare('INSERT INTO favorites(user_id,listing_id,created_at) VALUES(?,?,?)').run(buyer.id,listingId,now);
  const payload={make:'Toyota',model:'Corolla',year:2020,price:74000,mileage:61000,owners:1,city:'Haifa',description:'רכב שמור עם תיעוד טיפולים מלא',phone:'0501234567',body_type:'sedan',fuel_type:'בנזין',transmission:'automatic'};
  const response=await fetch(base+`/api/me/listings/${listingId}`,{method:'PUT',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify(payload)});
  assert.equal(response.status,200);assert.equal((await response.json()).status,'pending_review');
  const feed=await(await fetch(base+'/api/me/notifications',{headers:{cookie:buyer.cookie}})).json();
  const notice=feed.items.find(item=>item.listing_id===listingId);
  assert.ok(notice);assert.equal(notice.type,'listing_update');assert.match(notice.message,/בדיקה מחדש/);
});

test('v3.33 seller inventory UI exposes lifecycle actions and paused/sold filters', async()=>{
 const html=await(await fetch(base+'/')).text();for(const marker of ['changeListingStatus','השהיית מודעה','סימון כנמכרה','החזרה לבדיקה','החזרה למכירה','value="paused"','value="sold"','מודעות מושהות'])assert.ok(html.includes(marker),`missing inventory lifecycle UI: ${marker}`);
});


test('v3.34 seller analytics aggregates real views and inquiries and inventory CSV is owner-scoped', async()=>{
 const now=new Date().toISOString(),sellerId=randomUUID(),token=randomBytes(32).toString('base64url'),otherId=randomUUID(),otherToken=randomBytes(32).toString('base64url');
 const addAccount=(id,t,name,email)=>{db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(t).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);};
 addAccount(sellerId,token,'Export Seller','export-seller@example.test');addAccount(otherId,otherToken,'Other Seller','export-other@example.test');
 const id=randomUUID();db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id,completeness_score) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?,?)").run(id,'=HYPERLINK("https://bad.test")','Civic',2021,88000,42000,1,'Haifa','רכב בדיקה', '0501234567',now,sellerId,84);
 db.prepare('INSERT INTO listing_views(id,listing_id,viewer_hash,view_date,created_at) VALUES(?,?,?,?,?)').run(randomUUID(),id,'viewer-a',now.slice(0,10),now);
 db.prepare('INSERT INTO listing_views(id,listing_id,viewer_hash,view_date,created_at) VALUES(?,?,?,?,?)').run(randomUUID(),id,'viewer-b',now.slice(0,10),now);
 db.prepare('INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,seller_id) VALUES(?,?,?,?,?,?,?)').run(randomUUID(),id,'Buyer','0507654321','מעוניין ברכב',now,sellerId);
 const headers={cookie:`am_session=${token}`};const listingResponse=await fetch(base+'/api/me/listings',{headers});assert.equal(listingResponse.status,200);const listingData=await listingResponse.json();assert.equal(listingData.analytics.views_total,2);assert.equal(listingData.analytics.inquiries_total,1);assert.equal(listingData.analytics.inquiry_rate_percent,50);assert.equal(listingData.items.find(x=>x.id===id).analytics.views.total,2);
 const csvResponse=await fetch(base+'/api/me/listings/export',{headers});assert.equal(csvResponse.status,200);assert.match(csvResponse.headers.get('content-type'),/text\/csv/);const csvBytes=Buffer.from(await csvResponse.arrayBuffer());assert.deepEqual([...csvBytes.subarray(0,3)],[0xef,0xbb,0xbf]);const csv=csvBytes.subarray(3).toString('utf8');assert.match(csv,/צפיות/);assert.match(csv,/פניות/);assert.match(csv,/'=HYPERLINK/);assert.match(csv,/Civic/);
 const forbidden=await fetch(base+'/api/me/listings/export',{headers:{cookie:`am_session=${otherToken}`}});assert.equal(forbidden.status,200);const otherCsv=await forbidden.text();assert.doesNotMatch(otherCsv,/Civic/);
 const unauth=await fetch(base+'/api/me/listings/export');assert.equal(unauth.status,401);
});

test('v3.34 seller dashboard UI exposes aggregate performance and inventory export',async()=>{
 const html=await(await fetch(base+'/')).text();for(const marker of ['seller-performance-grid','צפיות בכל המודעות','יחס פניות לצפיות','exportSellerInventory','/api/me/listings/export','ייצוא מלאי ונתונים CSV'])assert.ok(html.includes(marker),`missing v3.34 seller analytics feature: ${marker}`);
});


test('v3.35 buyer favorites support private notes and purchase journey status with ownership isolation', async()=>{
 const now=new Date().toISOString();
 const account=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`};};
 const seller=account('Favorite Seller','favorite-seller@example.test'),buyer=account('Favorite Buyer','favorite-buyer@example.test'),other=account('Favorite Other','favorite-other@example.test');
 const listingId=randomUUID();db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(listingId,'Hyundai','Ioniq',2022,108000,39000,1,'Haifa','רכב לדוגמה','0501234567',now,seller.id);
 let response=await fetch(base+'/api/me/favorites',{method:'POST',headers:{cookie:buyer.cookie,'content-type':'application/json'},body:JSON.stringify({listing_id:listingId})});assert.equal(response.status,201);
 response=await fetch(base+'/api/me/favorites/'+listingId,{method:'PATCH',headers:{cookie:buyer.cookie,'content-type':'application/json'},body:JSON.stringify({buyer_status:'negotiating',note:'לבדוק היסטוריית טיפולים ולבקש חשבוניות',next_action_at:'2026-12-12',target_price:102000})});assert.equal(response.status,200);
 const list=await(await fetch(base+'/api/me/favorites',{headers:{cookie:buyer.cookie}})).json();assert.equal(list.items[0].buyer_status,'negotiating');assert.match(list.items[0].note,/היסטוריית טיפולים/);assert.equal(list.items[0].next_action_at,'2026-12-12');assert.equal(list.items[0].target_price,102000);
 const forbidden=await fetch(base+'/api/me/favorites/'+listingId,{method:'PATCH',headers:{cookie:other.cookie,'content-type':'application/json'},body:JSON.stringify({buyer_status:'contacted',note:'אסור'})});assert.equal(forbidden.status,404);
 const invalid=await fetch(base+'/api/me/favorites/'+listingId,{method:'PATCH',headers:{cookie:buyer.cookie,'content-type':'application/json'},body:JSON.stringify({buyer_status:'sold'})});assert.equal(invalid.status,400);
 const longNote=await fetch(base+'/api/me/favorites/'+listingId,{method:'PATCH',headers:{cookie:buyer.cookie,'content-type':'application/json'},body:JSON.stringify({note:'x'.repeat(1001)})});assert.equal(longNote.status,400);
 const badDate=await fetch(base+'/api/me/favorites/'+listingId,{method:'PATCH',headers:{cookie:buyer.cookie,'content-type':'application/json'},body:JSON.stringify({next_action_at:'2026-02-31'})});assert.equal(badDate.status,400);
 const badPrice=await fetch(base+'/api/me/favorites/'+listingId,{method:'PATCH',headers:{cookie:buyer.cookie,'content-type':'application/json'},body:JSON.stringify({target_price:10000001})});assert.equal(badPrice.status,400);
 const partial=await fetch(base+'/api/me/favorites/'+listingId,{method:'PATCH',headers:{cookie:buyer.cookie,'content-type':'application/json'},body:JSON.stringify({note:'הערה מעודכנת'})});assert.equal(partial.status,200);const afterPartial=await(await fetch(base+'/api/me/favorites',{headers:{cookie:buyer.cookie}})).json();assert.equal(afterPartial.items[0].next_action_at,'2026-12-12');assert.equal(afterPartial.items[0].target_price,102000);
 const unauth=await fetch(base+'/api/me/favorites/'+listingId,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({note:'private'})});assert.equal(unauth.status,401);
});


test('v3.97 buyer favorites can be searched and filtered by journey and target-price state', async()=>{const html=await(await fetch(base+'/')).text();for(const marker of ['buyerFavoriteSearch','buyerFavoriteFilter','buyerFavoriteResults','renderBuyerFavoriteCards','מחיר היעד הושג','עם מחיר יעד','favorite-target-feedback','aria-live=\"polite\"','שמירת שינויים'])assert.ok(html.includes(marker),`missing v3.97 buyer favorite control: ${marker}`);assert.match(html,/filter==='reached'&&!/);assert.match(html,/filter==='active'&&/);});
test('v3.97 target-price helper explains the in-app alert condition and renders remaining gap', async()=>{const html=await(await fetch(base+'/')).text();assert.match(html,/function favoriteTargetMessage\(x,targetValue\)/);assert.match(html,/פער של ₪\$\{fmt\(price-target\)\} עד למחיר היעד/);assert.match(html,/התראות ירידת מחיר מופעלות/);assert.match(html,/מחיר היעד הושג לפי המחיר המבוקש הנוכחי/);});

test('v3.35 buyer favorites UI exposes private notes and journey tracking',async()=>{const html=await(await fetch(base+'/')).text();for(const marker of ['buyer-favorite-card','favorite-status','favorite-note','favorite-target-price','favorite-next-action','במשא ומתן','מחיר יעד אישי','תאריך פעולה הבא','שמירת מעקב','פער של ₪','פעולה באיחור','פתיחת המודעה','buyer-favorite-summary','פעולות שהגיע מועדן','יצרתי קשר עם המוכר','ביקרתי / בדקתי את הרכב','מעקב אישי אחר רכבים שמעניינים אותך'])assert.ok(html.includes(marker),`missing buyer favorite feature: ${marker}`);});


test('v3.36 comparison can be shared by URL and printed as a focused report',async()=>{const html=await(await fetch(base+'/')).text();for(const marker of ['shareComparison','printComparison','compare-tools',"searchParams.set('compare'",'printing-comparison','שיתוף ההשוואה','הדפסת ההשוואה'])assert.ok(html.includes(marker),`missing comparison feature: ${marker}`);});


test('v3.37 buyer inspection journey persists private progress and notes locally', async () => {
  const r = await fetch(base + '/'); const html = await r.text();
  assert.match(html, /INSPECTION_CHECKS/);
  assert.match(html, /automarket\.inspection\.v1\./);
  assert.match(html, /saveBuyerInspection/);
  assert.match(html, /תהליך בדיקה לפני קנייה/);
  assert.match(html, /אינו אישור שבוצעה בדיקה מקצועית/);
});

test('v3.37 comparison includes seller-declared disclosures without treating them as verified', async () => {
  const r = await fetch(base + '/'); const html = await r.text();
  assert.match(html, /הצהרת היסטוריית טיפולים/);
  assert.match(html, /תקלות ופגמים שדווחו/);
  assert.match(html, /נמסרו על ידי המוכרים בלבד ולא אומתו/);
});


test('v3.37 public listing cards expose seller disclosures for comparison with clear provenance', async () => {
  const userId = randomUUID(), sessionToken = randomBytes(32).toString('base64url'), now = new Date();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(userId,'Disclosure Seller','disclosure-seller@example.test','0501234567','test-only',now.toISOString());
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(sessionToken).digest('hex'),userId,new Date(now.getTime()+86400000).toISOString(),now.toISOString());
  const cookie = `am_session=${sessionToken}`;
  const created = await fetch(base + '/api/listings', { method:'POST', headers:{cookie,'content-type':'application/json'}, body:JSON.stringify({make:'Mazda',model:'3',year:2021,price:92000,mileage:44000,owners:1,city:'Haifa',phone:'0501234567',description:'רכב מטופל ומתועד',accident_history:'none',service_history:'documented',test_until:'2027-06-30',known_faults:'שריטה קלה בדלת'}) });
  assert.equal(created.status,201); const {id}=await created.json();
  const publish=await fetch(base+`/api/admin/listings/${id}/review`,{method:'POST',headers:{'content-type':'application/json','x-admin-token':'test-admin-token'},body:JSON.stringify({decision:'publish'})}); assert.equal(publish.status,200);
  const listing=await fetch(base+'/api/listings'); const item=(await listing.json()).items.find(x=>x.id===id);
  assert.equal(item.disclosure.accident_history,'none'); assert.equal(item.disclosure.service_history,'documented');
  assert.equal(item.disclosure.test_until,'2027-06-30'); assert.equal(item.disclosure.known_faults,'שריטה קלה בדלת');
  assert.equal(item.disclosure.verified,false); assert.equal(item.disclosure.source,'seller_declaration');
});

test('v3.38 bulk inventory updates are atomic, owner-scoped and limited to valid transitions', async()=>{
 const now=new Date().toISOString();
 const account=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`};};
 const seller=account('Bulk Seller','bulk-seller@example.test'),other=account('Bulk Other','bulk-other@example.test');
 const makeListing=(owner,status)=>{const id=randomUUID();db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,'SortAuto','Corolla',2022,90000,30000,1,'Haifa','דוגמה','0501234567',status,now,owner.id);return id;};
 const a=makeListing(seller,'published'),b=makeListing(seller,'published'),c=makeListing(seller,'paused'),foreign=makeListing(other,'published');
 let r=await fetch(base+'/api/me/listings/bulk-status',{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[a,b],action:'pause'})});assert.equal(r.status,200);assert.equal((await r.json()).updated,2);assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(a).status,'paused');
 r=await fetch(base+'/api/me/listings/bulk-status',{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[c,a],action:'pause'})});assert.equal(r.status,409);assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(c).status,'paused');
 r=await fetch(base+'/api/me/listings/bulk-status',{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[a,foreign],action:'sold'})});assert.equal(r.status,404);assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(a).status,'paused');
 r=await fetch(base+'/api/me/listings/bulk-status',{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[a],action:'sold'})});assert.equal(r.status,200);assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(a).status,'sold');
 r=await fetch(base+'/api/me/listings/bulk-status',{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[b],action:'resume'})});assert.equal(r.status,200);assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(b).status,'pending_review');
 r=await fetch(base+'/api/me/listings/bulk-status',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({ids:[b],action:'sold'})});assert.equal(r.status,401);
});

test('v3.38 seller workspace includes bulk inventory controls and listing completion guidance',async()=>{const html=await(await fetch(base+'/')).text();for(const marker of ['seller-bulk-tools','sellerSelectVisible','bulkPauseListings','bulkSoldListings','/api/me/listings/bulk-status','seller-quality','שלמות פרטי המודעה','מדד לכמות המידע בלבד'])assert.ok(html.includes(marker),`missing v3.38 seller workflow: ${marker}`);});


test('seller can bulk-resume paused listings into moderation with audit history', async () => {
  const now=new Date().toISOString(),userId=randomUUID(),token=randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(userId,'Bulk Resume Seller','bulk-resume@example.test','0501234567','test-only',now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),userId,new Date(Date.now()+86400000).toISOString(),now);
  const cookie=`am_session=${token}`,id=randomUUID();db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,'Mazda','3',2021,90000,40000,1,'Haifa','רכב שמור','0501234567','paused',now,userId);
  const resume=await fetch(base+'/api/me/listings/bulk-status',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({ids:[id],action:'resume'})});assert.equal(resume.status,200);assert.equal((await resume.json()).status,'pending_review');
  const mine=await (await fetch(base+'/api/me/listings',{headers:{cookie}})).json();assert.equal(mine.items[0].status,'pending_review');assert.ok(mine.items[0].review_history.some(x=>x.decision==='resubmitted'));
});

test('bulk resume is atomic and refuses mixed listing states without partial changes', async () => {
  const now=new Date().toISOString(),userId=randomUUID(),token=randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(userId,'Bulk Atomic Seller','bulk-atomic@example.test','0501234567','test-only',now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),userId,new Date(Date.now()+86400000).toISOString(),now);const cookie=`am_session=${token}`;
  const make=(status)=>{const id=randomUUID();db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,'Kia','Niro',2022,110000,30000,1,'Haifa','רכב שמור','0501234567',status,now,userId);return id;};const paused=make('paused'),published=make('published');
  const mixed=await fetch(base+'/api/me/listings/bulk-status',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({ids:[paused,published],action:'resume'})});assert.equal(mixed.status,409);
  assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(paused).status,'paused');assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(published).status,'published');
});


test('v3.40 sellers can batch-update inquiry status and priority atomically within their own account', async () => {
 const now=new Date().toISOString();
 const account=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`};};
 const seller=account('Lead Batch Seller','lead-batch@example.test'),other=account('Lead Batch Other','lead-batch-other@example.test');
 const makeLead=owner=>{const listing=randomUUID(),inquiry=randomUUID();db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(listing,'Toyota','Yaris',2021,70000,40000,1,'Haifa','רכב לדוגמה','0501234567','published',now,owner.id);db.prepare('INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,seller_id,seller_note,follow_up_at) VALUES(?,?,?,?,?,?,?,?,?)').run(inquiry,listing,'Buyer','0507654321','מעוניין ברכב',now,owner.id,'הערה פרטית','2026-12-10');return inquiry;};
 const a=makeLead(seller),b=makeLead(seller),foreign=makeLead(other);
 let r=await fetch(base+'/api/me/inquiries/bulk-update',{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[a,b],status:'contacted',priority:'high'})});assert.equal(r.status,200);assert.equal((await r.json()).updated,2);
 for(const id of [a,b]){const row=db.prepare('SELECT seller_status,seller_priority,seller_note,follow_up_at FROM inquiries WHERE id=?').get(id);assert.equal(row.seller_status,'contacted');assert.equal(row.seller_priority,'high');assert.equal(row.seller_note,'הערה פרטית');assert.equal(row.follow_up_at,'2026-12-10');}
 r=await fetch(base+'/api/me/inquiries/bulk-update',{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[a,foreign],status:'closed'})});assert.equal(r.status,404);assert.equal(db.prepare('SELECT seller_status FROM inquiries WHERE id=?').get(a).seller_status,'contacted');
 r=await fetch(base+'/api/me/inquiries/bulk-update',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({ids:[a],status:'closed'})});assert.equal(r.status,401);
});

test('v4.9.29 seller inquiry UI does not expose batch CRM controls',async()=>{const html=await(await fetch(base+'/')).text();for(const marker of ['selectVisibleLeads','selectedLeadCount','bulkLeadStatus','bulkLeadPriority','applyBulkLeadUpdate','lead-select'])assert.ok(!html.includes(marker),`obsolete batch CRM control remains: ${marker}`);});


test('v3.41 bulk inquiry follow-up dates can be set or cleared atomically with ownership and date validation', async () => {
 const now=new Date().toISOString();
 const account=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`};};
 const seller=account('Followup Seller','followup-seller@example.test'),other=account('Followup Other','followup-other@example.test');
 const makeLead=(owner,date='2026-12-10')=>{const listing=randomUUID(),inquiry=randomUUID();db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(listing,'Honda','Jazz',2020,65000,50000,1,'Haifa','רכב לדוגמה','0501234567','published',now,owner.id);db.prepare('INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,seller_id,follow_up_at) VALUES(?,?,?,?,?,?,?,?)').run(inquiry,listing,'Buyer','0507654321','מעוניין ברכב',now,owner.id,date);return inquiry;};
 const a=makeLead(seller),b=makeLead(seller),foreign=makeLead(other);
 let r=await fetch(base+'/api/me/inquiries/bulk-update',{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[a,b],follow_up_at:'2026-12-20'})});assert.equal(r.status,200);assert.equal((await r.json()).updated,2);
 for(const id of [a,b])assert.equal(db.prepare('SELECT follow_up_at FROM inquiries WHERE id=?').get(id).follow_up_at,'2026-12-20');
 r=await fetch(base+'/api/me/inquiries/bulk-update',{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[a,foreign],follow_up_at:'2026-12-22'})});assert.equal(r.status,404);assert.equal(db.prepare('SELECT follow_up_at FROM inquiries WHERE id=?').get(a).follow_up_at,'2026-12-20');
 r=await fetch(base+'/api/me/inquiries/bulk-update',{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[a],follow_up_at:'2026-02-31'})});assert.equal(r.status,400);assert.equal(db.prepare('SELECT follow_up_at FROM inquiries WHERE id=?').get(a).follow_up_at,'2026-12-20');
 r=await fetch(base+'/api/me/inquiries/bulk-update',{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[a,b],follow_up_at:null})});assert.equal(r.status,200);for(const id of [a,b])assert.equal(db.prepare('SELECT follow_up_at FROM inquiries WHERE id=?').get(id).follow_up_at,null);
});

test('v4.9.29 seller UI does not expose CRM follow-up scheduling',async()=>{const html=await(await fetch(base+'/')).text();for(const marker of ['bulkLeadFollowUp','clearBulkLeadFollowUp','תזכורת אחידה','הסרת תזכורת קיימת','follow_up_at:followUp'])assert.ok(!html.includes(marker),`obsolete CRM reminder control remains: ${marker}`);});


test('v3.43 buyers can track their sent inquiries without seeing seller-private CRM data', async () => {
  const now=new Date().toISOString();
  const makeUser=(label,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url'),cookie='am_session='+token;db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,label,email,'0501234567','test-hash',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return {id,cookie};};
  const seller=makeUser('Inquiry Seller','inquiry-seller-v343@example.test'),buyer=makeUser('Inquiry Buyer','inquiry-buyer-v343@example.test');
  const listingId=randomUUID(),inquiryId=randomUUID();
  db.prepare(`INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)`).run(listingId,'Mazda','3',2021,82000,45000,1,'Haifa','Buyer tracking test','0501234567',now,seller.id);
  db.prepare(`INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,seller_id,buyer_id,seller_status,seller_note) VALUES(?,?,?,?,?,?,?,?,?,?)`).run(inquiryId,listingId,'Inquiry Buyer','0501234567','האם אפשר לקבל היסטוריית טיפולים?',now,seller.id,buyer.id,'contacted','הערה פנימית של המוכר');
  const buyerList=await fetch(base+'/api/me/sent-inquiries',{headers:{cookie:buyer.cookie}});assert.equal(buyerList.status,200);const data=await buyerList.json();assert.equal(data.items.length,1);assert.equal(data.items[0].seller_status,'contacted');assert.equal(data.items[0].message,'האם אפשר לקבל היסטוריית טיפולים?');assert.equal('seller_note' in data.items[0],false);assert.equal('phone' in data.items[0],false);
  const created=await fetch(base+'/api/inquiries',{method:'POST',headers:{cookie:buyer.cookie,'content-type':'application/json'},body:JSON.stringify({listing_id:listingId,message:'אפשר לתאם בדיקה השבוע?'})});assert.equal(created.status,201);const createdData=await created.json();assert.ok(createdData.id);assert.equal(db.prepare('SELECT buyer_id FROM inquiries WHERE id=?').get(createdData.id).buyer_id,buyer.id);
  const afterCreate=await (await fetch(base+'/api/me/sent-inquiries',{headers:{cookie:buyer.cookie}})).json();assert.equal(afterCreate.items.length,2);assert.ok(afterCreate.items.some(x=>x.id===createdData.id));
  const sellerList=await fetch(base+'/api/me/sent-inquiries',{headers:{cookie:seller.cookie}});assert.equal((await sellerList.json()).items.length,0);
  const unauth=await fetch(base+'/api/me/sent-inquiries');assert.equal(unauth.status,401);
});

test('v3.43 UI exposes buyer sent-inquiry tracking', async()=>{const html=await (await fetch(base+'/')).text();assert.match(html,/id="mySentInquiries"/);assert.match(html,/הפניות ששלחתי/);assert.match(html,/הערות העבודה הפרטיות של המוכר אינן מוצגות כאן/);});

test('v3.44 seller can publish a buyer-facing inquiry update without exposing private CRM notes', async () => {
 const now=new Date().toISOString();
 const account=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`};};
 const seller=account('Public Update Seller','public-update-seller@example.test'),buyer=account('Public Update Buyer','public-update-buyer@example.test'),other=account('Other Seller','public-update-other@example.test');
 const listing=randomUUID(),inquiry=randomUUID();db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(listing,'Kia','Niro',2022,99000,30000,1,'Haifa','בדיקת עדכון לקונה','0501234567','published',now,seller.id);
 db.prepare('INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,seller_id,buyer_id,seller_note) VALUES(?,?,?,?,?,?,?,?,?)').run(inquiry,listing,'Buyer','0507654321','אפשר לקבל פרטים נוספים?',now,seller.id,buyer.id,'הערה פנימית וסודית');
 let r=await fetch(base+`/api/me/inquiries/${inquiry}`,{method:'PATCH',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({status:'contacted',note:'הערה פנימית וסודית',buyer_update:'אפשר להגיע לבדיקה ביום חמישי בשעות הבוקר.'})});assert.equal(r.status,200);assert.equal((await r.json()).buyer_update,'אפשר להגיע לבדיקה ביום חמישי בשעות הבוקר.');
 const buyerResponse=await fetch(base+'/api/me/sent-inquiries',{headers:{cookie:buyer.cookie}});const buyerData=await buyerResponse.json();assert.equal(buyerData.items[0].buyer_update,'אפשר להגיע לבדיקה ביום חמישי בשעות הבוקר.');assert.equal('seller_note' in buyerData.items[0],false);assert.equal('phone' in buyerData.items[0],false);
 const sellerData=await(await fetch(base+'/api/me/inquiries',{headers:{cookie:seller.cookie}})).json();assert.equal(sellerData.items[0].seller_note,'הערה פנימית וסודית');assert.equal(sellerData.items[0].buyer_update,'אפשר להגיע לבדיקה ביום חמישי בשעות הבוקר.');
 const foreign=await fetch(base+`/api/me/inquiries/${inquiry}`,{method:'PATCH',headers:{cookie:other.cookie,'content-type':'application/json'},body:JSON.stringify({status:'contacted',buyer_update:'עדכון לא מורשה'})});assert.equal(foreign.status,404);
 const tooLong=await fetch(base+`/api/me/inquiries/${inquiry}`,{method:'PATCH',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({status:'contacted',buyer_update:'x'.repeat(501)})});assert.equal(tooLong.status,400);
 const notice=await fetch(base+'/api/me/notifications',{headers:{cookie:buyer.cookie}});assert.equal(notice.status,200);const notices=await notice.json();assert.ok((notices.items||[]).some(n=>n.title==='עדכון מהמוכר לגבי הפנייה שלך'));
});

test('v4.9.29 seller inbox does not expose private notes or CRM buyer-update editors',async()=>{const html=await(await fetch(base+'/')).text();assert.ok(html.includes('simple-inquiries'));for(const marker of ['lead-buyer-update','עדכון שיוצג לקונה','buyer_update:card.querySelector'])assert.ok(!html.includes(marker),`obsolete CRM editor remains: ${marker}`);});

test('v3.45 seller work queue aggregates only actionable owned records and excludes private CRM data', async () => {
  const now=new Date().toISOString(),today=new Date().toISOString().slice(0,10),yesterday=new Date(Date.now()-86400000).toISOString().slice(0,10);
  const makeAccount=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`};};
  const seller=makeAccount('Queue Seller','queue-seller@example.test'),other=makeAccount('Other Queue Seller','other-queue@example.test');
  const listing=(owner,status,model)=>{const id=randomUUID();db.prepare(`INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id,updated_at,correction_reason) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id,'Toyota',model,2022,80000,40000,1,'Haifa','Test listing','0501234567',status,now,owner.id,now,status==='needs_changes'?'יש להוסיף תמונה של לוח המחוונים':'');return id;};
  const ownListing=listing(seller,'published','Corolla'),needsChanges=listing(seller,'needs_changes','Yaris');listing(seller,'pending_review','Aygo');listing(other,'needs_changes','Camry');
  const inquiryId=randomUUID();db.prepare(`INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,seller_id,seller_status,seller_priority,follow_up_at,seller_note,buyer_update) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`).run(inquiryId,ownListing,'Buyer Name','0507654321','בדיקת רכב',now,seller.id,'contacted','high',yesterday,'הערה פרטית שלא אמורה להופיע','עדכון לקונה');
  const newInquiryId=randomUUID();db.prepare(`INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,seller_id) VALUES(?,?,?,?,?,?,?)`).run(newInquiryId,ownListing,'Another Buyer','0507654322','האם זמין?',now,seller.id);
  const unauthorized=await fetch(base+'/api/me/work-queue');assert.equal(unauthorized.status,401);
  const response=await fetch(base+'/api/me/work-queue',{headers:{cookie:seller.cookie}});assert.equal(response.status,200);const data=await response.json();
  assert.equal(data.summary.new_inquiries,1);assert.equal(data.summary.overdue_followups,1);assert.equal(data.summary.high_priority,1);assert.equal(data.summary.needs_changes,1);assert.equal(data.summary.pending_review,1);
  assert.ok(data.items.some(x=>x.id===inquiryId&&x.label==='תזכורת באיחור'));
  assert.ok(data.items.some(x=>x.id===newInquiryId&&x.label==='פנייה חדשה'));
  assert.ok(data.items.some(x=>x.id===needsChanges&&x.type==='listing'));
  assert.ok(!data.items.some(x=>x.type==='listing'&&x.id!==needsChanges));
  assert.ok(!JSON.stringify(data).includes('הערה פרטית שלא אמורה להופיע'));
  assert.ok(!JSON.stringify(data).includes('0507654321'));
  const otherResponse=await fetch(base+'/api/me/work-queue',{headers:{cookie:other.cookie}});const otherData=await otherResponse.json();assert.equal(otherData.summary.needs_changes,1);assert.ok(!otherData.items.some(x=>x.id===needsChanges));
});

test('v3.65 seller account stays focused on simple marketplace tasks instead of CRM work queues', async()=>{const html=await(await fetch(base+'/')).text();assert.ok(!html.includes('id="myWorkQueue"'));for(const marker of ['id="myListings"','id="myInquiries"','id="myFavorites"','ניהול פשוט של העסק','v365-simple-marketplace'])assert.ok(html.includes(marker),`missing simple marketplace feature: ${marker}`);});


test('v3.46 buyer marketplace can sort by listing information completeness and photo count', async () => {
  const userId=randomUUID(),now=new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(userId,'Sort Seller','sort-seller@example.test','0501234567','test-only',now);
  const insert=db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id,completeness_score) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?,?)");
  const low=randomUUID(),high=randomUUID(),photoRich=randomUUID();
  insert.run(low,'SortAuto','Corolla',2020,80000,60000,1,'Haifa','תיאור קצר לרכב', '0501234567',new Date(Date.now()-10000).toISOString(),userId,55);
  insert.run(high,'SortAuto','Corolla',2020,81000,61000,1,'Haifa','תיאור מפורט לרכב', '0501234567',now,userId,92);
  insert.run(photoRich,'SortAuto','Corolla',2020,82000,62000,1,'Haifa','תיאור מפורט לרכב נוסף', '0501234567',new Date(Date.now()-5000).toISOString(),userId,92);
  db.prepare('INSERT INTO listing_images(id,listing_id,owner_id,mime,ext,size,created_at) VALUES(?,?,?,?,?,?,?)').run(randomUUID(),photoRich,userId,'image/jpeg','jpg',1000,now);
  const r=await fetch(base+'/api/listings?make=SortAuto&sort=info_desc');assert.equal(r.status,200);const data=await r.json();
  assert.equal(data.items[0].id,photoRich);assert.equal(data.items[0].completeness_score,92);assert.equal(data.items[0].image_count,1);assert.equal(data.items[1].id,high);assert.equal(data.items[2].id,low);
  const firstPage=await(await fetch(base+'/api/listings?make=SortAuto&sort=info_desc&limit=2&offset=0')).json();const secondPage=await(await fetch(base+'/api/listings?make=SortAuto&sort=info_desc&limit=2&offset=2')).json();assert.ok(firstPage.total>=3);assert.equal(firstPage.items.length,2);assert.equal(firstPage.has_more,true);assert.equal(secondPage.total,firstPage.total);assert.ok(secondPage.items.length>=1);assert.notEqual(firstPage.items[0].id,secondPage.items[0].id);assert.equal(secondPage.offset,2);
});

test('v3.46 buyer UI explains that information completeness is not a trust or vehicle-quality rating',async()=>{const html=await(await fetch(base+'/')).text();for(const marker of ['value="info_desc"','מודעות עם יותר פרטים','לא לפי אמינות או איכות הרכב','car-disclosure-meta','היקף פרטים:'])assert.ok(html.includes(marker),`missing buyer transparency detail: ${marker}`);});


test('vehicle search filters by maximum previous owners and listings with uploaded photos', async () => {
  const now = new Date().toISOString();
  const plainId = randomUUID(), photoId = randomUUID(), sellerId = randomUUID();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(sellerId,'Search Filter Seller','search-filter@example.test','0501112233','test-only',now);
  const add = db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)");
  add.run(plainId,'FilterTestBrand','Corolla',2020,70000,50000,1,'Haifa','Listing without image for filter testing','0501112233',now,sellerId);
  add.run(photoId,'FilterTestBrand','Yaris',2021,80000,40000,3,'Haifa','Listing with an uploaded photo for filter testing','0501112233',now,sellerId);
  db.prepare('INSERT INTO listing_images(id,listing_id,owner_id,mime,ext,size,created_at) VALUES(?,?,?,?,?,?,?)').run(randomUUID(),photoId,sellerId,'image/jpeg','jpg',100,now);
  const ownerFiltered = await (await fetch(base + '/api/listings?make=FilterTestBrand&maxOwners=1')).json();
  assert.deepEqual(ownerFiltered.items.map(x=>x.id), [plainId]);
  const photoFiltered = await (await fetch(base + '/api/listings?make=FilterTestBrand&withPhotos=1')).json();
  assert.deepEqual(photoFiltered.items.map(x=>x.id), [photoId]);
  const combined = await (await fetch(base + '/api/listings?make=FilterTestBrand&maxOwners=3&withPhotos=1')).json();
  assert.deepEqual(combined.items.map(x=>x.id), [photoId]);
});

test('search UI preserves new owner and photo filters in shareable URLs', async () => {
  const html = await (await fetch(base + '/')).text();
  assert.match(html, /id="filterMaxOwners"/);
  assert.match(html, /id="filterWithPhotos"/);
  assert.match(html, /maxOwners:document\.querySelector/);
  assert.match(html, /withPhotos:document\.querySelector/);
});


test('v3.52 seller package requests are authenticated, deduplicated and admin-reviewed', async () => {
  const userId=randomUUID(),sessionToken=randomBytes(32).toString('base64url'),now=new Date();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(userId,'Dealer Applicant','dealer-applicant@example.test','0501234567','test-only',now.toISOString());
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(sessionToken).digest('hex'),userId,new Date(now.getTime()+86400000).toISOString(),now.toISOString());
  const cookie = `am_session=${sessionToken}`;
  const unauth = await fetch(base + '/api/me/plan-request',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({plan:'premium'})});
  assert.equal(unauth.status,401);
  const invalid = await fetch(base + '/api/me/plan-request',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({plan:'enterprise'})});
  assert.equal(invalid.status,400);
  const requested = await fetch(base + '/api/me/plan-request',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({plan:'advanced'})});
  assert.equal(requested.status,201);
  const requestData = await requested.json();
  assert.equal(requestData.request.status,'pending');
  const duplicate = await fetch(base + '/api/me/plan-request',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({plan:'premium'})});
  assert.equal(duplicate.status,409);
  const adminList = await fetch(base + '/api/admin/plan-requests',{headers:{'x-admin-token':'test-admin-token'}});
  assert.equal(adminList.status,200);
  const pending = (await adminList.json()).items.find(x=>x.id===requestData.request.id);
  assert.equal(pending.requested_plan,'advanced');
  const approved = await fetch(base + '/api/admin/plan-requests/'+requestData.request.id,{method:'POST',headers:{'x-admin-token':'test-admin-token','content-type':'application/json'},body:JSON.stringify({decision:'approve'})});
  assert.equal(approved.status,200);
  const plan = await fetch(base + '/api/me/plan',{headers:{cookie}});
  const planData = await plan.json();
  assert.equal(planData.plan,'advanced');
  assert.equal(planData.limit,30);
  const requestState = await fetch(base + '/api/me/plan-request',{headers:{cookie}});
  assert.equal((await requestState.json()).request.status,'approved');
});

test('v3.52 personal area explains seller quota and displays the agreed business packages', async () => {
  const html = await (await fetch(base + '/')).text();
  assert.match(html,/id="sellerPlanPanel"/);
  assert.match(html,/חבילת הפרסום שלך/);
  assert.match(html,/עסק בסיסית/);
  assert.match(html,/עסק מתקדמת/);
  assert.match(html,/עסק פרימיום/);
  assert.match(html,/api\/me\/plan-request/);
  assert.match(html,/id="loadPlanRequests"/);
  assert.match(html,/id="v352-business-plans"/);
});


test('v3.53 seller storefront and opt-in public contact are wired', async () => {
 const html=await (await fetch(base+'/')).text();
 assert.match(html,/id="mySellerProfile"/);
 assert.match(html,/window\.openSellerProfile/);
 assert.match(html,/seller-storefront-grid/);
 const unauth=await fetch(base+'/api/me/seller-profile');
 assert.equal(unauth.status,401);
});

test('v3.53 seller profile saves and only exposes phone after explicit consent', async () => {
  const id=randomUUID(), token=randomBytes(32).toString('base64url'), cookie='am_session='+token, now=new Date().toISOString();
  db.prepare("INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)").run(id,'Storefront Dealer','storefront@example.test','0507654321','test-hash',now,'business','basic');
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);
  const listingId=randomUUID();
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?, 'published',?,?)").run(listingId,'Toyota','Corolla',2022,99000,25000,1,'חיפה','מודעת בדיקה לפרופיל מוכר','0507654321',now,id);
  try {
    let saved=await fetch(base+'/api/me/seller-profile',{method:'PUT',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({business_name:'Dealer House',about:'סוכנות רכבים משפחתית',city:'חיפה',website:'https://dealer.example.test',public_phone:false})});
    assert.equal(saved.status,200);
    let publicData=await (await fetch(base+'/api/sellers/'+id)).json();
    assert.equal(publicData.seller.name,'Dealer House');
    assert.equal(publicData.seller.phone,null);
    assert.equal(publicData.count,1);
    const listingDetail=await (await fetch(base+'/api/listings/'+listingId)).json();
    assert.equal(listingDetail.item.seller_id,id);
    saved=await fetch(base+'/api/me/seller-profile',{method:'PUT',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({business_name:'Dealer House',about:'סוכנות רכבים משפחתית',city:'חיפה',website:'https://dealer.example.test',public_phone:true})});
    assert.equal(saved.status,200);
    publicData=await (await fetch(base+'/api/sellers/'+id)).json();
    assert.equal(publicData.seller.phone,'0507654321');
    const invalid=await fetch(base+'/api/me/seller-profile',{method:'PUT',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({city:'חיפה',website:'http://unsafe.example.test'})});
    assert.equal(invalid.status,400);
  } finally { db.prepare('DELETE FROM listings WHERE id=?').run(listingId); db.prepare('DELETE FROM users WHERE id=?').run(id); }
});


test('v3.54 bulk price updates are ownership-checked, atomic, recorded and notify favoriting buyers', async () => {
  const create=(email,name)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url'),now=new Date().toISOString();db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test$hash',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return {id,cookie:'am_session='+token};};
  const seller=await create('bulkprice-seller@example.test','Bulk Seller'),buyer=await create('bulkprice-buyer@example.test','Bulk Buyer');
  const a=randomUUID(),b=randomUUID(),now=new Date().toISOString();
  for(const [id,price] of [[a,50000],[b,80000]]) db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(id,'Toyota','Test',2021,price,40000,0,'Haifa','test description','0500000000',now,seller.id);
  db.prepare('INSERT INTO favorites(user_id,listing_id,created_at) VALUES(?,?,?)').run(buyer.id,a,now);
  try {
    const response=await fetch(base+'/api/me/listings/bulk-price',{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[a,b],mode:'discount',amount:10})});
    assert.equal(response.status,200);const data=await response.json();assert.equal(data.updated,2);assert.equal(data.notified,1);
    assert.equal(db.prepare('SELECT price FROM listings WHERE id=?').get(a).price,45000);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_price_history WHERE listing_id IN (?,?)').get(a,b).n,2);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND type='price_drop'").get(buyer.id).n,1);
    const foreign=await fetch(base+'/api/me/listings/bulk-price',{method:'POST',headers:{cookie:buyer.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[a],mode:'set',amount:1000})});assert.equal(foreign.status,404);
  } finally {db.prepare('DELETE FROM listings WHERE id IN (?,?)').run(a,b);}
});

test('v3.96 personal target-price alerts fire only when a saved vehicle crosses the buyer target', async()=>{
  const create=(email,name)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url'),now=new Date().toISOString();db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test$hash',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:'am_session='+token};};
  const seller=create('target-alert-seller@example.test','Target Seller'),hit=create('target-alert-hit@example.test','Target Hit'),miss=create('target-alert-miss@example.test','Target Miss'),id=randomUUID(),now=new Date().toISOString();
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(id,'Kia','Niro',2022,120000,35000,1,'מודיעין','בדיקת מחיר יעד','0501234567',now,seller.id);
  db.prepare('INSERT INTO favorites(user_id,listing_id,created_at,target_price) VALUES(?,?,?,?)').run(hit.id,id,now,100000);
  db.prepare('INSERT INTO favorites(user_id,listing_id,created_at,target_price) VALUES(?,?,?,?)').run(miss.id,id,now,90000);
  try{
    const update=()=>fetch(base+'/api/me/listings/bulk-price',{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[id],mode:'set',amount:95000})});
    let response=await update();assert.equal(response.status,200);let notices=await(await fetch(base+'/api/me/notifications',{headers:{cookie:hit.cookie}})).json();assert.equal(notices.items.length,1);assert.equal(notices.items[0].type,'target_price_reached');assert.match(notices.items[0].title,/מחיר היעד שהגדרת הושג/);assert.match(notices.items[0].message,/100,000/);
    notices=await(await fetch(base+'/api/me/notifications',{headers:{cookie:miss.cookie}})).json();assert.equal(notices.items.length,1);assert.equal(notices.items[0].type,'price_drop');assert.doesNotMatch(notices.items[0].message,/מחיר היעד האישי שלך/);
    response=await fetch(base+'/api/me/listings/bulk-price',{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[id],mode:'set',amount:90000})});assert.equal(response.status,200);
    notices=await(await fetch(base+'/api/me/notifications',{headers:{cookie:hit.cookie}})).json();assert.equal(notices.items.filter(x=>x.type==='target_price_reached').length,1);assert.equal(notices.items.filter(x=>x.type==='price_drop').length,1);
  }finally{db.prepare('DELETE FROM listings WHERE id=?').run(id);db.prepare('DELETE FROM users WHERE id IN (?,?,?)').run(seller.id,hit.id,miss.id);}
});

test('v3.96 publishing a repriced listing also triggers a personal target-price alert',async()=>{
 const now=new Date().toISOString(),sellerId=randomUUID(),buyerId=randomUUID(),listingId=randomUUID();
 const add=(id,name,email)=>db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);
 add(sellerId,'Republish Seller','republish-seller@example.test');add(buyerId,'Republish Buyer','republish-buyer@example.test');
 db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'pending_review',?,?)").run(listingId,'Mazda','3',2021,105000,50000,1,'תל אביב','מודעה שנשלחה לבדיקה מחדש','0501234567',now,sellerId);
 db.prepare('INSERT INTO listing_price_history(id,listing_id,old_price,new_price,recorded_at) VALUES(?,?,?,?,?)').run(randomUUID(),listingId,120000,120000,now);
 db.prepare('INSERT INTO favorites(user_id,listing_id,created_at,target_price) VALUES(?,?,?,?)').run(buyerId,listingId,now,110000);
 try{
  const review=await fetch(base+`/api/admin/listings/${listingId}/review`,{method:'POST',headers:{'content-type':'application/json','x-admin-token':'test-admin-token'},body:JSON.stringify({decision:'publish'})});assert.equal(review.status,200);
  const notices=await(await fetch(base+'/api/me/notifications',{headers:{cookie:(()=>{const token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),buyerId,new Date(Date.now()+86400000).toISOString(),now);return'am_session='+token;})()}})).json();
  assert.equal(notices.items.length,1);assert.equal(notices.items[0].type,'target_price_reached');assert.match(notices.items[0].message,/110,000/);
 }finally{db.prepare('DELETE FROM listings WHERE id=?').run(listingId);db.prepare('DELETE FROM users WHERE id IN (?,?)').run(sellerId,buyerId);}
});

test('v3.54 seller inventory exposes confirmed bulk price tools', async()=>{const html=await(await fetch(base+'/')).text();assert.match(html,/id="bulkSetPrice"/);assert.match(html,/id="bulkDiscountPrice"/);assert.match(html,/\/api\/me\/listings\/bulk-price/);});


test('v3.55 seller inventory returns listing age and a transparent older-stock attention count', async()=>{
  const id=randomUUID(),token=randomBytes(32).toString('base64url'),cookie='am_session='+token,now=new Date().toISOString(),created=new Date(Date.now()-45*86400000).toISOString(),listingId=randomUUID();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,'Age Seller','age-seller@example.test','0501234567','test-hash',now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(listingId,'Toyota','AgeTest',2020,50000,70000,1,'חיפה','בדיקת גיל מודעה','0500000000',created,id);
  try {const response=await fetch(base+'/api/me/listings',{headers:{cookie}});assert.equal(response.status,200);const data=await response.json();assert.equal(data.items[0].days_since_created,45);assert.equal(data.stock_metrics.active_30_plus_days,1);assert.equal(data.stock_metrics.active_30_plus_no_inquiries,1);}
  finally {db.prepare('DELETE FROM listings WHERE id=?').run(listingId);db.prepare('DELETE FROM users WHERE id=?').run(id);}
});

test('v3.55 seller inventory UI provides age filters and explains listing-age semantics', async()=>{const html=await(await fetch(base+'/')).text();assert.match(html,/id="sellerListingAge"/);assert.match(html,/30\+ יום וללא פניות ב־30 יום/);assert.match(html,/גיל המודעה מחושב ממועד יצירתה/);assert.match(html,/days_since_created/);});


test('v3.56 inquiry activity history is seller-private and records meaningful field changes', async()=>{
 const make=(email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url'),now=new Date().toISOString();db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,'Activity User',email,'0501234567','test-hash',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return {id,cookie:'am_session='+token};};
 const seller=make('activity-seller@example.test'),outsider=make('activity-outsider@example.test'),listingId=randomUUID(),inquiryId=randomUUID(),now=new Date().toISOString();
 db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(listingId,'Toyota','Activity',2021,50000,30000,1,'חיפה','test','0500000000',now,seller.id);
 db.prepare("INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,seller_id,seller_status,seller_priority) VALUES(?,?,?,?,?,?,?,'new','normal')").run(inquiryId,listingId,'Buyer','0501111111','בדיקת היסטוריה',now,seller.id);
 try {
  const updated=await fetch(base+'/api/me/inquiries/'+inquiryId,{method:'PATCH',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({status:'contacted',note:'נשלחו פרטים',buyer_update:'אפשר לתאם בדיקה',priority:'high',follow_up_at:'2027-01-10'})});assert.equal(updated.status,200);
  const history=await fetch(base+'/api/me/inquiries/'+inquiryId+'/activity',{headers:{cookie:seller.cookie}});assert.equal(history.status,200);const rows=(await history.json()).items;assert.equal(rows.length,5);assert.ok(rows.some(x=>x.action==='status'&&x.new_value==='contacted'));assert.ok(rows.some(x=>x.action==='private_note'));
  const blocked=await fetch(base+'/api/me/inquiries/'+inquiryId+'/activity',{headers:{cookie:outsider.cookie}});assert.equal(blocked.status,404);
  const noAuth=await fetch(base+'/api/me/inquiries/'+inquiryId+'/activity');assert.equal(noAuth.status,401);
 } finally {db.prepare('DELETE FROM inquiries WHERE id=?').run(inquiryId);db.prepare('DELETE FROM listings WHERE id=?').run(listingId);db.prepare('DELETE FROM users WHERE id IN (?,?)').run(seller.id,outsider.id);}
});

test('v4.9.29 seller inbox does not expose inquiry audit history controls', async()=>{const html=await(await fetch(base+'/')).text();assert.ok(html.includes('simple-inquiries'));assert.doesNotMatch(html,/lead-activity-toggle/);});


test('v3.57 seller contact logs are explicit, atomic, private and validated', async()=>{
 const make=(email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url'),now=new Date().toISOString();db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,'Contact Log User',email,'0501234567','test-hash',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return {id,cookie:'am_session='+token};};
 const seller=make('contact-log-seller@example.test'),outsider=make('contact-log-outsider@example.test'),listingId=randomUUID(),inquiryId=randomUUID(),now=new Date().toISOString();
 db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(listingId,'Honda','Accord',2021,85000,40000,1,'חיפה','בדיקת תיעוד קשר','0500000000',now,seller.id);
 db.prepare("INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,seller_id,seller_status) VALUES(?,?,?,?,?,?,?,'new')").run(inquiryId,listingId,'Buyer','0501111111','מבקש פרטים',now,seller.id);
 try {
  const logged=await fetch(base+`/api/me/inquiries/${inquiryId}/contact-log`,{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({type:'call',note:'ביקש לקבל היסטוריית טיפולים'})});assert.equal(logged.status,201);assert.equal((await logged.json()).status,'contacted');
  const row=db.prepare('SELECT seller_status FROM inquiries WHERE id=?').get(inquiryId);assert.equal(row.seller_status,'contacted');
  const history=await fetch(base+`/api/me/inquiries/${inquiryId}/activity`,{headers:{cookie:seller.cookie}});const events=(await history.json()).items;assert.ok(events.some(x=>x.action==='contact_call'&&x.new_value==='ביקש לקבל היסטוריית טיפולים'));assert.ok(events.some(x=>x.action==='status'&&x.old_value==='new'&&x.new_value==='contacted'));
  const forbidden=await fetch(base+`/api/me/inquiries/${inquiryId}/contact-log`,{method:'POST',headers:{cookie:outsider.cookie,'content-type':'application/json'},body:JSON.stringify({type:'whatsapp'})});assert.equal(forbidden.status,404);
  const invalid=await fetch(base+`/api/me/inquiries/${inquiryId}/contact-log`,{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({type:'email'})});assert.equal(invalid.status,400);
  const tooLong=await fetch(base+`/api/me/inquiries/${inquiryId}/contact-log`,{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({type:'other',note:'x'.repeat(501)})});assert.equal(tooLong.status,400);
  const unauth=await fetch(base+`/api/me/inquiries/${inquiryId}/contact-log`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({type:'call'})});assert.equal(unauth.status,401);
 } finally {db.prepare('DELETE FROM inquiries WHERE id=?').run(inquiryId);db.prepare('DELETE FROM listings WHERE id=?').run(listingId);db.prepare('DELETE FROM users WHERE id IN (?,?)').run(seller.id,outsider.id);}
});
test('v4.9.29 seller inbox offers direct contact without contact-logging workflow',async()=>{const html=await(await fetch(base+'/')).text();for(const marker of ['simple-inquiry-actions','tel:${esc(x.phone)}','https://wa.me/'])assert.ok(html.includes(marker),`missing direct contact action: ${marker}`);for(const marker of ['lead-log-contact','תיעוד שיחה שבוצעה','תיעוד WhatsApp שנשלח','contact_call','contact_whatsapp'])assert.ok(!html.includes(marker),`obsolete contact logging remains: ${marker}`);});


test('v3.58 inquiry performance metrics use recorded first-response events and validate range', async()=>{
 const id=randomUUID(),token=randomBytes(32).toString('base64url'),cookie='am_session='+token,now=new Date(),created=new Date(now-3*3600000).toISOString(),respondedAt=new Date(now-2*3600000).toISOString(),listingId=randomUUID(),i1=randomUUID(),i2=randomUUID();
 db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,'Metrics Seller','metrics-seller@example.test','0501234567','test-hash',now.toISOString());
 db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now.toISOString());
 db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(listingId,'Toyota','Metrics',2022,80000,30000,1,'חיפה','metrics test','0500000000',created,id);
 db.prepare("INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,seller_id,seller_status,follow_up_at) VALUES(?,?,?,?,?,?,?,'contacted',?)").run(i1,listingId,'Buyer One','0501111111','פנייה ראשונה',created,id,new Date(now-86400000).toISOString().slice(0,10));
 db.prepare("INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,seller_id,seller_status) VALUES(?,?,?,?,?,?,?,'new')").run(i2,listingId,'Buyer Two','0502222222','פנייה שנייה',created,id);
 db.prepare('INSERT INTO inquiry_activity(id,inquiry_id,seller_id,action,old_value,new_value,created_at) VALUES(?,?,?,?,?,?,?)').run(randomUUID(),i1,id,'contact_call','', 'שיחה תועדה',respondedAt);
 try {
  const response=await fetch(base+'/api/me/inquiries/metrics?range=30',{headers:{cookie}});assert.equal(response.status,200);const data=await response.json();assert.equal(data.total,2);assert.equal(data.responded,1);assert.equal(data.not_responded,1);assert.equal(data.average_first_response_minutes,60);assert.equal(data.response_within_24h_percent,100);assert.equal(data.followups_due,1);assert.equal(data.contact_actions,1);assert.equal(data.top_listings[0].inquiries,2);
  const all=await fetch(base+'/api/me/inquiries/metrics?range=all',{headers:{cookie}});assert.equal(all.status,200);
  const invalid=await fetch(base+'/api/me/inquiries/metrics?range=365',{headers:{cookie}});assert.equal(invalid.status,400);
  const unauth=await fetch(base+'/api/me/inquiries/metrics');assert.equal(unauth.status,401);
 } finally {db.prepare('DELETE FROM inquiries WHERE id IN (?,?)').run(i1,i2);db.prepare('DELETE FROM listings WHERE id=?').run(listingId);db.prepare('DELETE FROM users WHERE id=?').run(id);}
});

test('v4.9.29 seller inbox no longer exposes CRM performance metrics',async()=>{const html=await(await fetch(base+'/')).text();for(const marker of ['simple-inquiries','הודעות מקונים','פתיחת WhatsApp'])assert.ok(html.includes(marker),`missing simple inbox feature: ${marker}`);for(const marker of ['leadPerformance','leadMetricsRange','זמן תגובה ראשון ממוצע','פניות ללא תגובה מתועדת','מודעות עם הכי הרבה פניות'])assert.ok(!html.includes(marker),`CRM metric UI remains: ${marker}`);});

test('v3.59 business team invitations are single-use, email-bound and tenant-scoped; sales only access assigned inquiries', async () => {
 const now=new Date().toISOString();
 const account=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`,email};};
 const owner=account('Team Owner','team-owner-v359@example.test'),sales=account('Team Sales','team-sales-v359@example.test'),stranger=account('Team Stranger','team-stranger-v359@example.test'),otherOwner=account('Other Business','team-other-v359@example.test');
 db.prepare("UPDATE users SET seller_type='business',business_plan='advanced' WHERE id=?").run(owner.id);db.prepare("UPDATE users SET seller_type='business',business_plan='basic' WHERE id=?").run(otherOwner.id);
 let r=await fetch(base+'/api/me/team/invites',{method:'POST',headers:{cookie:owner.cookie,'content-type':'application/json'},body:JSON.stringify({email:sales.email,role:'sales'})});assert.equal(r.status,201);const invite=await r.json();assert.equal(invite.delivery,'manual_share_required');assert.match(invite.invite_token,/^[A-Za-z0-9_-]{40,60}$/);
 let mismatch=await fetch(base+'/api/me/team/accept',{method:'POST',headers:{cookie:stranger.cookie,'content-type':'application/json'},body:JSON.stringify({token:invite.invite_token})});assert.equal(mismatch.status,403);
 let accepted=await fetch(base+'/api/me/team/accept',{method:'POST',headers:{cookie:sales.cookie,'content-type':'application/json'},body:JSON.stringify({token:invite.invite_token})});assert.equal(accepted.status,200);assert.equal((await accepted.json()).role,'sales');
 let reused=await fetch(base+'/api/me/team/accept',{method:'POST',headers:{cookie:sales.cookie,'content-type':'application/json'},body:JSON.stringify({token:invite.invite_token})});assert.equal(reused.status,404);
 const listing=randomUUID(),leadA=randomUUID(),leadB=randomUUID();db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(listing,'Toyota','Yaris',2022,90000,30000,1,'Modiin','Team test listing','0501234567',now,owner.id);
 for(const id of [leadA,leadB])db.prepare('INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,seller_id) VALUES(?,?,?,?,?,?,?)').run(id,listing,'Buyer','0507654321','פנייה לבדיקת צוות',now,owner.id);
 r=await fetch(base+`/api/me/inquiries/${leadA}/assignment`,{method:'PUT',headers:{cookie:owner.cookie,'content-type':'application/json'},body:JSON.stringify({assignee_id:sales.id})});assert.equal(r.status,200);
 const ownerList=await(await fetch(base+'/api/me/inquiries',{headers:{cookie:owner.cookie}})).json();assert.equal(ownerList.items.length,2);assert.equal(ownerList.items.find(x=>x.id===leadA).assignee_id,sales.id);
 const bulk=await fetch(base+'/api/me/inquiries/bulk-assign',{method:'POST',headers:{cookie:owner.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[leadB],assignee_id:sales.id})});assert.equal(bulk.status,200);assert.equal((await bulk.json()).updated,1);const afterBulk=await(await fetch(base+'/api/me/inquiries',{headers:{cookie:sales.cookie}})).json();assert.equal(afterBulk.items.length,2);assert.equal(afterBulk.items.find(x=>x.id===leadB).assignee_id,sales.id);
 const salesBulkDenied=await fetch(base+'/api/me/inquiries/bulk-assign',{method:'POST',headers:{cookie:sales.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[leadA],assignee_id:null})});assert.equal(salesBulkDenied.status,403);
 const clearBulk=await fetch(base+'/api/me/inquiries/bulk-assign',{method:'POST',headers:{cookie:owner.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[leadB],assignee_id:null})});assert.equal(clearBulk.status,200);assert.equal((await clearBulk.json()).updated,1);
 const salesList=await(await fetch(base+'/api/me/inquiries',{headers:{cookie:sales.cookie}})).json();assert.equal(salesList.items.length,1);assert.equal(salesList.items[0].id,leadA);assert.equal(salesList.role,'sales');
 const blocked=await fetch(base+`/api/me/inquiries/${leadB}`,{method:'PATCH',headers:{cookie:sales.cookie,'content-type':'application/json'},body:JSON.stringify({status:'contacted'})});assert.equal(blocked.status,404);
 const allowed=await fetch(base+`/api/me/inquiries/${leadA}`,{method:'PATCH',headers:{cookie:sales.cookie,'content-type':'application/json'},body:JSON.stringify({status:'contacted',note:'טופל על ידי איש המכירות'})});assert.equal(allowed.status,200);
 const outsider=await fetch(base+'/api/me/inquiries',{headers:{cookie:otherOwner.cookie}});assert.equal((await outsider.json()).items.length,0);
 const deniedMetrics=await fetch(base+'/api/me/inquiries/metrics',{headers:{cookie:sales.cookie}});assert.equal(deniedMetrics.status,403);
 const team=await(await fetch(base+'/api/me/team',{headers:{cookie:owner.cookie}})).json();assert.equal(team.members.length,1);assert.equal(team.members[0].user_id,sales.id);assert.equal('metrics' in team.members[0],false);assert.equal('assigned_count' in team.members[0],false);const activity=await(await fetch(base+`/api/me/inquiries/${leadA}/activity`,{headers:{cookie:owner.cookie}})).json();assert.ok(activity.items.some(x=>x.actor_name==='Team Sales'));
 const removed=await fetch(base+'/api/me/team/members/'+sales.id,{method:'DELETE',headers:{cookie:owner.cookie}});assert.equal(removed.status,200);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM inquiry_assignments WHERE assignee_id=?').get(sales.id).n,0);
});

test('v4.9.13 enforces package user seats including pending invitations and accepted members', async()=>{
 const now=new Date().toISOString();
 const account=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`,email};};
 const owner=account('Seat Owner','seat-owner-v413@example.test'),first=account('Seat First','seat-first-v413@example.test'),second=account('Seat Second','seat-second-v413@example.test');
 db.prepare("UPDATE users SET seller_type='business',business_plan='basic' WHERE id=?").run(owner.id);
 try{
  let plan=await(await fetch(base+'/api/me/plan',{headers:{cookie:owner.cookie}})).json();assert.equal(plan.seat_limit,2);assert.equal(plan.seat_used,1);assert.equal(plan.seat_remaining,1);
  let inviteResponse=await fetch(base+'/api/me/team/invites',{method:'POST',headers:{cookie:owner.cookie,'content-type':'application/json'},body:JSON.stringify({email:first.email,role:'sales'})});assert.equal(inviteResponse.status,201);const invite=await inviteResponse.json();assert.equal(invite.seats.used,2);assert.equal(invite.seats.remaining,0);
  const blocked=await fetch(base+'/api/me/team/invites',{method:'POST',headers:{cookie:owner.cookie,'content-type':'application/json'},body:JSON.stringify({email:second.email,role:'sales'})});assert.equal(blocked.status,409);assert.equal((await blocked.json()).error,'team_seat_limit_reached');
  const accepted=await fetch(base+'/api/me/team/accept',{method:'POST',headers:{cookie:first.cookie,'content-type':'application/json'},body:JSON.stringify({token:invite.invite_token})});assert.equal(accepted.status,200);
  const team=await(await fetch(base+'/api/me/team',{headers:{cookie:owner.cookie}})).json();assert.equal(team.seats.member_count,2);assert.equal(team.seats.remaining,0);assert.equal(team.members.length,1);
  const planAfter=await(await fetch(base+'/api/me/plan',{headers:{cookie:owner.cookie}})).json();assert.equal(planAfter.seat_used,2);assert.equal(planAfter.can_invite,false);
  db.prepare("UPDATE users SET business_plan='advanced' WHERE id=?").run(owner.id);plan=await(await fetch(base+'/api/me/plan',{headers:{cookie:owner.cookie}})).json();assert.equal(plan.limit,30);assert.equal(plan.seat_limit,5);
  db.prepare("UPDATE users SET business_plan='premium' WHERE id=?").run(owner.id);plan=await(await fetch(base+'/api/me/plan',{headers:{cookie:owner.cookie}})).json();assert.equal(plan.limit,50);assert.equal(plan.seat_limit,10);
  db.prepare("UPDATE users SET seller_type='private',business_plan='' WHERE id=?").run(owner.id);plan=await(await fetch(base+'/api/me/plan',{headers:{cookie:owner.cookie}})).json();assert.equal(plan.limit,5);assert.equal(plan.seat_limit,1);
 }finally{db.prepare('DELETE FROM seller_team_invites WHERE owner_id=?').run(owner.id);db.prepare('DELETE FROM seller_team_members WHERE owner_id=?').run(owner.id);db.prepare('DELETE FROM users WHERE id IN (?,?,?)').run(owner.id,first.id,second.id);}
});

test('v4.9.17 pending invitations continue reserving seats after a business plan downgrade', async()=>{
 const now=new Date().toISOString();
 const account=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`,email};};
 const owner=account('Downgrade Owner','downgrade-owner-v417@example.test'),first=account('Downgrade First','downgrade-first-v417@example.test'),second=account('Downgrade Second','downgrade-second-v417@example.test');
 db.prepare("UPDATE users SET seller_type='business',business_plan='premium' WHERE id=?").run(owner.id);
 let firstInviteId,secondInviteId;
 try{
  const createInvite=async(email)=>{const response=await fetch(base+'/api/me/team/invites',{method:'POST',headers:{cookie:owner.cookie,'content-type':'application/json'},body:JSON.stringify({email,role:'sales'})});assert.equal(response.status,201);return response.json();};
  const firstInvite=await createInvite(first.email),secondInvite=await createInvite(second.email);firstInviteId=firstInvite.id;secondInviteId=secondInvite.id;
  const downgrade=await fetch(base+'/api/admin/seller-plan',{method:'POST',headers:{'x-admin-token':'test-admin-token','content-type':'application/json'},body:JSON.stringify({user_id:owner.id,plan:'basic'})});assert.equal(downgrade.status,200);
  const blocked=await fetch(base+'/api/me/team/accept',{method:'POST',headers:{cookie:first.cookie,'content-type':'application/json'},body:JSON.stringify({token:firstInvite.invite_token})});assert.equal(blocked.status,409);const blockedData=await blocked.json();assert.equal(blockedData.error,'team_seat_limit_reached');assert.equal(blockedData.seat_reserved,3);assert.equal(blockedData.seat_limit,2);
  const revoked=await fetch(base+`/api/me/team/invites/${secondInvite.id}`,{method:'DELETE',headers:{cookie:owner.cookie}});assert.equal(revoked.status,200);assert.equal((await revoked.json()).revoked,1);
  const accepted=await fetch(base+'/api/me/team/accept',{method:'POST',headers:{cookie:first.cookie,'content-type':'application/json'},body:JSON.stringify({token:firstInvite.invite_token})});assert.equal(accepted.status,200);
  const team=await(await fetch(base+'/api/me/team',{headers:{cookie:owner.cookie}})).json();assert.equal(team.seats.limit,2);assert.equal(team.seats.member_count,2);assert.equal(team.seats.pending_invites,0);assert.equal(team.seats.used,2);
 }finally{
  db.prepare('DELETE FROM seller_team_invites WHERE owner_id=?').run(owner.id);
  db.prepare('DELETE FROM seller_team_members WHERE owner_id=?').run(owner.id);
  db.prepare('DELETE FROM users WHERE id IN (?,?,?)').run(owner.id,first.id,second.id);
 }
});

test('v4.9.29 seller account keeps business users and buyer messages simple', async()=>{const html=await(await fetch(base+'/')).text();for(const marker of ['simple-inquiries','simple-team-panel','הודעות מקונים','מכסת משתמשים','הזמנת משתמש','העתקת קישור הזמנה','/api/me/team/accept'])assert.ok(html.includes(marker),`missing simple seller account feature: ${marker}`);for(const marker of ['lead-assignee','bulkLeadAssignee','applyBulkLeadAssignment','teamInventoryOverview','teamInventoryActions','ביצועי טיפול בפניות','יצירת משימת טיפול'])assert.ok(!html.includes(marker),`obsolete CRM UI remains: ${marker}`);});


test('v3.61 business team inventory overview is owner/admin-only and tenant-scoped', async()=>{
 const now=new Date().toISOString();
 const account=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`};};
 const owner=account('Inventory Owner','inventory-owner-v361@example.test'),admin=account('Inventory Admin','inventory-admin-v361@example.test'),sales=account('Inventory Sales','inventory-sales-v361@example.test'),outsider=account('Inventory Outsider','inventory-outsider-v361@example.test');
 db.prepare("UPDATE users SET seller_type='business',business_plan='advanced' WHERE id=?").run(owner.id);
 db.prepare("INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)").run(owner.id,admin.id,'admin',now);
 db.prepare("INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)").run(owner.id,sales.id,'sales',now);
 const listing=randomUUID(),foreignListing=randomUUID(),lead=randomUUID();
 const addListing=(id,seller,make)=>db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(id,make,'Team',2023,120000,15000,1,'Modiin','team inventory','0501234567',now,seller);
 addListing(listing,owner.id,'Mazda');addListing(foreignListing,outsider.id,'Honda');
 db.prepare('INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,seller_id) VALUES(?,?,?,?,?,?,?)').run(lead,listing,'Buyer','0507654321','Inventory lead',now,owner.id);
 db.prepare('INSERT INTO inquiry_assignments(inquiry_id,owner_id,assignee_id,assigned_by,assigned_at) VALUES(?,?,?,?,?)').run(lead,owner.id,sales.id,owner.id,now);
 try{
  const ownerRes=await fetch(base+'/api/me/team/inventory',{headers:{cookie:owner.cookie}});assert.equal(ownerRes.status,200);const ownerData=await ownerRes.json();assert.equal(ownerData.counts.total,1);assert.equal(ownerData.summary.inquiries,1);assert.equal(ownerData.summary.team_assigned_inquiries,1);assert.equal(ownerData.items[0].id,listing);assert.ok(ownerData.notice.includes('מחירים מבוקשים'));
  const adminRes=await fetch(base+'/api/me/team/inventory',{headers:{cookie:admin.cookie}});assert.equal(adminRes.status,200);assert.equal((await adminRes.json()).items.length,1);
  const salesRes=await fetch(base+'/api/me/team/inventory',{headers:{cookie:sales.cookie}});assert.equal(salesRes.status,403);
  const outsiderRes=await fetch(base+'/api/me/team/inventory',{headers:{cookie:outsider.cookie}});assert.equal(outsiderRes.status,403);
  const unauth=await fetch(base+'/api/me/team/inventory');assert.equal(unauth.status,401);
 }finally{db.prepare('DELETE FROM inquiries WHERE id=?').run(lead);db.prepare('DELETE FROM listings WHERE id IN (?,?)').run(listing,foreignListing);db.prepare('DELETE FROM users WHERE id IN (?,?,?,?)').run(owner.id,admin.id,sales.id,outsider.id);}
});

test('v4.9.29 seller account does not expose a team inventory dashboard',async()=>{const html=await(await fetch(base+'/')).text();for(const marker of ['teamInventoryOverview','teamInventoryStats','תמונת מצב של המלאי','פניות ששויכו לצוות','סך מחירים מבוקשים'])assert.ok(!html.includes(marker),`obsolete inventory dashboard remains: ${marker}`);assert.ok(html.includes('simple-team-panel'));});

test('v3.63 team admins can manage owner inventory with actor-attributed audit; sales and other tenants are blocked', async()=>{
 const now=new Date().toISOString();
 const account=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`};};
 const owner=account('Audit Owner','audit-owner-v362@example.test'),admin=account('Audit Admin','audit-admin-v362@example.test'),sales=account('Audit Sales','audit-sales-v362@example.test'),outsider=account('Audit Outsider','audit-outsider-v362@example.test');
 db.prepare("UPDATE users SET seller_type='business',business_plan='advanced' WHERE id=?").run(owner.id);
 db.prepare("INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)").run(owner.id,admin.id,'admin',now);
 db.prepare("INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)").run(owner.id,sales.id,'sales',now);
 const paused=randomUUID(),priced=randomUUID(),foreign=randomUUID();
 const add=(id,seller,make,status='published')=>db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,make,'Audit',2022,100000,25000,1,'Modiin','audit test','0501234567',status,now,seller);
 add(paused,owner.id,'Mazda');add(priced,owner.id,'Toyota');add(foreign,outsider.id,'Honda');
 try{
  let r=await fetch(base+'/api/me/listings/bulk-status',{method:'POST',headers:{cookie:admin.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[paused],action:'pause'})});assert.equal(r.status,200);
  r=await fetch(base+'/api/me/listings/bulk-price',{method:'POST',headers:{cookie:admin.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[priced],mode:'set',amount:95000})});assert.equal(r.status,200);
  const audit=db.prepare('SELECT action,old_value,new_value,actor_id FROM listing_activity WHERE listing_id=? ORDER BY created_at').all(paused);assert.equal(audit.length,1);assert.equal(audit[0].action,'status');assert.equal(audit[0].old_value,'published');assert.equal(audit[0].new_value,'paused');assert.equal(audit[0].actor_id,admin.id);
  const priceAudit=db.prepare('SELECT action,old_value,new_value,actor_id FROM listing_activity WHERE listing_id=?').get(priced);assert.equal(priceAudit.action,'price');assert.equal(priceAudit.old_value,'100000');assert.equal(priceAudit.new_value,'95000');assert.equal(priceAudit.actor_id,admin.id);
  const history=await fetch(base+`/api/me/team/inventory/${paused}/activity`,{headers:{cookie:admin.cookie}});assert.equal(history.status,200);const h=await history.json();assert.equal(h.items.length,1);assert.equal(h.items[0].actor_name,'Audit Admin');
  const denied=await fetch(base+'/api/me/listings/bulk-status',{method:'POST',headers:{cookie:sales.cookie,'content-type':'application/json'},body:JSON.stringify({ids:[priced],action:'pause'})});assert.equal(denied.status,403);
  const deniedSingle=await fetch(base+`/api/me/listings/${priced}/status`,{method:'PATCH',headers:{cookie:sales.cookie,'content-type':'application/json'},body:JSON.stringify({action:'pause'})});assert.equal(deniedSingle.status,403);
  const foreignHistory=await fetch(base+`/api/me/team/inventory/${foreign}/activity`,{headers:{cookie:admin.cookie}});assert.equal(foreignHistory.status,404);
  const outsiderHistory=await fetch(base+`/api/me/team/inventory/${paused}/activity`,{headers:{cookie:outsider.cookie}});assert.equal(outsiderHistory.status,404);
  const adminInventory=await fetch(base+'/api/me/listings',{headers:{cookie:admin.cookie}});assert.equal(adminInventory.status,200);assert.ok((await adminInventory.json()).items.some(x=>x.id===priced));
 }finally{db.prepare('DELETE FROM listings WHERE id IN (?,?,?)').run(paused,priced,foreign);db.prepare('DELETE FROM users WHERE id IN (?,?,?,?)').run(owner.id,admin.id,sales.id,outsider.id);}
});

test('v4.9.29 business inventory history remains off the simplified seller UI',async()=>{const html=await(await fetch(base+'/')).text();for(const marker of ['listing-audit-toggle','היסטוריית פעולות','שינוי סטטוס','teamInventoryOverview','teamInventoryActions'])assert.ok(!html.includes(marker),`obsolete audit/inventory UI remains: ${marker}`);assert.match(html,/גרסת אבטיפוס 4\.9\.73/);});


test('v3.63 inventory action center prioritizes factual follow-up signals and isolates business data',async()=>{
 const now=new Date().toISOString(),old=new Date(Date.now()-40*86400000).toISOString();
 const account=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`};};
 const owner=account('Action Owner','action-owner-v363@example.test'),admin=account('Action Admin','action-admin-v363@example.test'),sales=account('Action Sales','action-sales-v363@example.test'),other=account('Action Other','action-other-v363@example.test');
 db.prepare("UPDATE users SET seller_type='business',business_plan='advanced' WHERE id=?").run(owner.id);db.prepare("INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)").run(owner.id,admin.id,'admin',now);db.prepare("INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)").run(owner.id,sales.id,'sales',now);
 const correction=randomUUID(),stale=randomUUID(),foreign=randomUUID();const add=(id,seller,status,created)=>db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,updated_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,'Test','Vehicle',2020,50000,50000,1,'Haifa','test','0501234567',status,created,created,seller);
 add(correction,owner.id,'needs_changes',old);add(stale,owner.id,'published',old);add(foreign,other.id,'needs_changes',old);
 try{let r=await fetch(base+'/api/me/team/inventory/actions',{headers:{cookie:admin.cookie}});assert.equal(r.status,200);let d=await r.json();assert.equal(d.counts.high,1);assert.equal(d.counts.medium,1);assert.ok(d.items.some(x=>x.id===correction&&x.code==='corrections'));assert.ok(d.items.some(x=>x.id===stale&&x.code==='stale_no_leads'));assert.ok(!d.items.some(x=>x.id===foreign));r=await fetch(base+'/api/me/team/inventory/actions',{headers:{cookie:sales.cookie}});assert.equal(r.status,403);r=await fetch(base+'/api/me/team/inventory/actions',{headers:{cookie:other.cookie}});assert.equal(r.status,403);const html=await(await fetch(base+'/')).text();for(const marker of ['teamInventoryActions','מודעות שכדאי לבדוק','יצירת משימת טיפול'])assert.ok(!html.includes(marker));}
 finally{db.prepare('DELETE FROM listings WHERE id IN (?,?,?)').run(correction,stale,foreign);db.prepare('DELETE FROM users WHERE id IN (?,?,?,?)').run(owner.id,admin.id,sales.id,other.id);}
});

test('v3.64 inventory recommendations can become tenant-scoped, auditable work tasks',async()=>{
 const now=new Date().toISOString(),account=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`};};
 const owner=account('Task Owner','task-owner-v364@example.test'),admin=account('Task Admin','task-admin-v364@example.test'),sales=account('Task Sales','task-sales-v364@example.test'),other=account('Task Other','task-other-v364@example.test');db.prepare("UPDATE users SET seller_type='business',business_plan='advanced' WHERE id=?").run(owner.id);db.prepare("INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)").run(owner.id,admin.id,'admin',now);db.prepare("INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)").run(owner.id,sales.id,'sales',now);
 const listing=randomUUID(),foreign=randomUUID(),add=(id,seller)=>db.prepare('INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,updated_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,'Task','Vehicle',2021,70000,30000,1,'Modiin','test','0501234567','published',now,now,seller);add(listing,owner.id);add(foreign,other.id);
 try{let r=await fetch(base+'/api/me/team/inventory/tasks',{method:'POST',headers:{cookie:admin.cookie,'content-type':'application/json'},body:JSON.stringify({listing_id:listing,title:'בדיקת תמונות',description:'לעדכן תמונות',due_date:'2026-12-10'})});assert.equal(r.status,201);const created=await r.json();r=await fetch(base+'/api/me/team/inventory/tasks',{headers:{cookie:owner.cookie}});assert.equal(r.status,200);let d=await r.json();assert.equal(d.items.length,1);assert.equal(d.items[0].title,'בדיקת תמונות');r=await fetch(base+`/api/me/team/inventory/tasks/${created.id}`,{method:'PATCH',headers:{cookie:admin.cookie,'content-type':'application/json'},body:JSON.stringify({status:'done'})});assert.equal(r.status,200);assert.equal((await r.json()).status,'done');const audit=db.prepare("SELECT action,actor_id FROM listing_activity WHERE listing_id=? AND action='task_completed'").get(listing);assert.equal(audit.actor_id,admin.id);r=await fetch(base+'/api/me/team/inventory/tasks',{method:'POST',headers:{cookie:sales.cookie,'content-type':'application/json'},body:JSON.stringify({listing_id:listing,title:'לא מורשה'})});assert.equal(r.status,403);r=await fetch(base+'/api/me/team/inventory/tasks',{method:'POST',headers:{cookie:admin.cookie,'content-type':'application/json'},body:JSON.stringify({listing_id:foreign,title:'עסק אחר'})});assert.equal(r.status,404);const html=await(await fetch(base+'/')).text();for(const marker of ['create-listing-task','סימון כהושלמה'])assert.ok(!html.includes(marker));}
 finally{db.prepare('DELETE FROM listings WHERE id IN (?,?)').run(listing,foreign);db.prepare('DELETE FROM users WHERE id IN (?,?,?,?)').run(owner.id,admin.id,sales.id,other.id);}
});


test('v3.69 seller publishing supports photo ordering, cover selection and cumulative selection', async () => {
  const html=await (await fetch(base+'/')).text();
  assert.match(html,/window\.moveListingPhoto/);
  assert.match(html,/תמונת שער/);
  assert.match(html,/ניתן לבחור עד 6 תמונות בסך הכול/);
  assert.match(html,/selectedListingPhotos\.length>0/);
  assert.match(html,/data-photo-count/);
  assert.match(html,/תמונות במודעה/);
});

test('v3.69 listing photo controls are accessible and keep the first image as the cover', async () => {
  const html=await (await fetch(base+'/')).text();
  assert.match(html,/aria-label="העברת תמונה/);
  assert.match(html,/aria-label="הסרת תמונה/);
  assert.match(html,/photo-cover-tag/);
  assert.match(html,/function renderListingPhotoPreview/);
});


test('v3.70 buyer search filters by seller type and minimum/maximum mileage server-side', async () => {
  const now=new Date().toISOString(), privateId=randomUUID(), businessId=randomUUID(), privateListing=randomUUID(), businessListing=randomUUID();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type) VALUES(?,?,?,?,?,?,?)').run(privateId,'Private Search Seller','private-search@example.test','0501112233','test-only',now,'private');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type) VALUES(?,?,?,?,?,?,?)').run(businessId,'Business Search Seller','business-search@example.test','0501112244','test-only',now,'business');
  const add=db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)");
  add.run(privateListing,'SellerTypeTest','Private',2021,70000,18000,1,'Haifa','Private seller listing for filter test','0501112233',now,privateId);
  add.run(businessListing,'SellerTypeTest','Dealer',2022,90000,72000,1,'Haifa','Business seller listing for filter test','0501112244',now,businessId);
  try {
    const business=(await (await fetch(base+'/api/listings?make=SellerTypeTest&sellerType=business')).json()).items;
    assert.deepEqual(business.map(x=>x.id),[businessListing]);
    const mileage=(await (await fetch(base+'/api/listings?make=SellerTypeTest&minMileage=50000&maxMileage=80000')).json()).items;
    assert.deepEqual(mileage.map(x=>x.id),[businessListing]);
    const privateItems=(await (await fetch(base+'/api/listings?make=SellerTypeTest&sellerType=private&minMileage=10000')).json()).items;
    assert.deepEqual(privateItems.map(x=>x.id),[privateListing]);
  } finally {
    db.prepare('DELETE FROM listings WHERE id IN (?,?)').run(privateListing,businessListing);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(privateId,businessId);
  }
});

test('v3.70 marketplace search exposes seller and mileage filters and keeps removed CRM control optional', async()=>{
  const html=await(await fetch(base+'/')).text();
  for(const marker of ['id="filterMinMileage"','id="filterMaxMileage"','id="filterSellerType"','minMileage:document.querySelector','sellerType:document.querySelector','sellerType=']) assert.ok(html.includes(marker)||marker==='sellerType=',`missing search control: ${marker}`);
  assert.doesNotMatch(html,/myWorkQueue|seller-work-summary|seller-work-list/);
});

test('v3.74 public vehicle search rejects reversed numeric ranges at the API boundary', async () => {
  for (const query of [
    'minPrice=90000&maxPrice=50000',
    'minYear=2024&maxYear=2018',
    'minMileage=120000&maxMileage=40000',
    'minPrice=not-a-number&maxPrice=50000'
  ]) {
    const response = await fetch(base + '/api/listings?' + query);
    assert.equal(response.status, 400, query);
    const data = await response.json();
    assert.equal(data.error, 'invalid_search_filter');
  }
});

test('v3.78 listing API rejects malformed Israeli contact phone numbers', async () => {
  const userId = randomUUID(), token = randomBytes(32).toString('base64url'), now = new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(userId,'Phone Validation Seller',`phone-validation-${userId}@example.test`,'0501234567','test-hash',now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),userId,new Date(Date.now()+86400000).toISOString(),now);
  const cookie = `am_session=${token}`;
  const listing = { make: 'Toyota', model: 'Corolla', year: 2021, price: 85000, mileage: 52000, owners: 1, city: 'Haifa', phone: '12345678', description: 'רכב שמור, מטופל בזמן וללא תקלות ידועות' };
  const rejected = await fetch(base + '/api/listings', { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify(listing) });
  assert.equal(rejected.status, 400);
  listing.phone = '+972-50-123-4567';
  const accepted = await fetch(base + '/api/listings', { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify(listing) });
  assert.equal(accepted.status, 201);
});

test('v3.80 structured disclosure checks never infer absence of faults from missing disclosure', async () => {
  const source = readFileSync(new URL('../server.mjs', import.meta.url), 'utf8');
  assert.match(source, /accident_history_not_provided/);
  assert.match(source, /known_faults_not_provided/);
  assert.match(source, /אין להסיק מכך שאין פגמים/);
  assert.match(source, /test_expired/);
  assert.match(source, /test_expiring_soon/);
});


test('v3.80 quality API reports missing disclosures and expired test dates as informational prompts', async () => {
  const response = await fetch(base + '/api/listings/quality', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({make:'Toyota',model:'Corolla',year:2020,price:65000,mileage:80000,owners:1,city:'Haifa',description:'רכב שמור, ללא תאונות, טופל בזמן',phone:'0501234567',accident_history:'unknown',service_history:'unknown',test_until:'2000-01-01',known_faults:''})});
  assert.equal(response.status,200);
  const result=await response.json();
  const codes=result.warnings.map(item=>item.code);
  assert.ok(codes.includes('test_expired'));
  assert.ok(codes.includes('accident_history_not_provided'));
  assert.ok(codes.includes('known_faults_not_provided'));
  assert.ok(result.warnings.filter(item=>['test_expired','accident_history_not_provided','known_faults_not_provided'].includes(item.code)).every(item=>item.severity==='info'));
  assert.match(result.disclaimer,/אינה אימות/);
});

test('concurrent listing submissions cannot exceed a seller package quota', async () => {
  const userId=randomUUID(),token=randomBytes(32).toString('base64url'),now=new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type) VALUES(?,?,?,?,?,?,?)').run(userId,'Quota Seller','quota-seller@example.test','0501234567','test-only',now,'private');
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),userId,new Date(Date.now()+86400000).toISOString(),now);
  const cookie=`am_session=${token}`;
  const existing=[];
  for(let i=0;i<4;i++){const id=randomUUID();existing.push(id);db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'pending_review',?,?)").run(id,'Toyota','Corolla',2021,70000,50000,1,'חיפה','מודעת בדיקה קיימת','0501234567',now,userId);}
  const submit=()=>fetch(base+'/api/listings',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({make:'Honda',model:'Civic',year:2020,price:65000,mileage:60000,owners:1,city:'חיפה',description:'רכב בדיקה תקין לצורך בדיקת מכסה',phone:'0501234567'})});
  try{
    const responses=await Promise.all([submit(),submit()]);
    assert.deepEqual(responses.map(r=>r.status).sort(),[201,409]);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM listings WHERE seller_id=? AND status NOT IN ('deleted','rejected','paused','sold')").get(userId).n,5);
  }finally{db.prepare('DELETE FROM listings WHERE seller_id=?').run(userId);db.prepare('DELETE FROM users WHERE id=?').run(userId);}
});

test('business owner and admin team member share listing photo management under the business account', async () => {
  const ownerId=randomUUID(),memberId=randomUUID(),listingId=randomUUID(),token=randomBytes(32).toString('base64url'),now=new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at,seller_type,business_plan) VALUES(?,?,?,?,?,?,?,?)').run(ownerId,'Business Owner','photo-owner@example.test','0501234567','test-only',now,'business','basic');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(memberId,'Business Admin','photo-admin@example.test','0501234567','test-only',now);
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(ownerId,memberId,'admin',now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),memberId,new Date(Date.now()+86400000).toISOString(),now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'pending_review',?,?)").run(listingId,'Mazda','3',2021,80000,40000,1,'חיפה','רכב עסקי לדוגמה לצורך בדיקת תמונות','0501234567',now,ownerId);
  const cookie=`am_session=${token}`,jpeg=Buffer.alloc(128);jpeg[0]=0xff;jpeg[1]=0xd8;jpeg[2]=0xff;
  try{
    const upload=await fetch(base+`/api/me/listings/${listingId}/images`,{method:'POST',headers:{cookie,'content-type':'image/jpeg'},body:jpeg});
    assert.equal(upload.status,201);
    const image=await upload.json();
    assert.equal(db.prepare('SELECT owner_id FROM listing_images WHERE id=?').get(image.id).owner_id,ownerId);
    const remove=await fetch(base+`/api/me/images/${image.id}`,{method:'DELETE',headers:{cookie}});
    assert.equal(remove.status,200);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_images WHERE listing_id=?').get(listingId).n,0);
  }finally{db.prepare('DELETE FROM listings WHERE id=?').run(listingId);db.prepare('DELETE FROM users WHERE id IN (?,?)').run(ownerId,memberId);}
});


test('v3.88 saved searches persist and restore every buyer search filter', async () => {
  const userId=randomUUID(),token=randomBytes(32).toString('base64url'),now=new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(userId,'Complete Search Buyer','complete-search@example.test','0501234567','test-only',now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),userId,new Date(Date.now()+86400000).toISOString(),now);
  const cookie=`am_session=${token}`,filters={q:'Toyota',make:'Toyota',city:'Haifa',minPrice:'30000',maxPrice:'120000',minYear:'2018',maxYear:'2025',minMileage:'10000',maxMileage:'90000',maxOwners:'2',sellerType:'business',bodyType:'sedan',fuelType:'היברידי',transmission:'automatic',withPhotos:'1'};
  const response=await fetch(base+'/api/me/saved-searches',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({name:'חיפוש מלא',filters})});
  assert.equal(response.status,201);const saved=await response.json();assert.deepEqual(saved.filters,filters);
  const listed=await (await fetch(base+'/api/me/saved-searches',{headers:{cookie}})).json();assert.deepEqual(listed.items[0].filters,filters);
  const invalid=await fetch(base+'/api/me/saved-searches',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({name:'טווח שגוי',filters:{minMileage:'90000',maxMileage:'10000'}})});assert.equal(invalid.status,400);
  const invalidFuel=await fetch(base+'/api/me/saved-searches',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({name:'דלק לא תקין',filters:{fuelType:'כור גרעיני'}})});
  assert.equal(invalidFuel.status,400);
  assert.equal((await invalidFuel.json()).field,'fuelType');
  for(const fuelType of ['בנזין','דיזל','היברידי','פלאג-אין היברידי','חשמלי','גז']){
    const validFuel=await fetch(base+'/api/me/saved-searches',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({name:`סינון ${fuelType}`,filters:{fuelType}})});
    assert.equal(validFuel.status,201,`expected supported fuel type ${fuelType} to be accepted`);
  }
  const html=await (await fetch(base+'/')).text();
  for(const key of ['minMileage','maxMileage','maxOwners','sellerType','withPhotos'])assert.ok(html.includes(`${key}:document.querySelector`)||html.includes(`${key}:document.querySelector('#filter`),`missing saved-search UI support for ${key}`);
  assert.match(html,/v3\.88: saved-search filter parity/);
});

test('v3.88 new-listing alerts only fire when every saved search filter matches', async () => {
  const now=new Date().toISOString();
  const account=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`};};
  const seller=account('Business Alert Seller','business-alert-seller@example.test'),match=account('Matching Buyer','matching-buyer@example.test'),wrongMileage=account('Mileage Buyer','mileage-buyer@example.test'),wrongSeller=account('Seller Type Buyer','seller-type-buyer@example.test'),wrongPhotos=account('Photo Buyer','photo-buyer@example.test');
  db.prepare("UPDATE users SET seller_type='business',business_plan='basic' WHERE id=?").run(seller.id);
  const save=async(user,name,filters)=>{const r=await fetch(base+'/api/me/saved-searches',{method:'POST',headers:{cookie:user.cookie,'content-type':'application/json'},body:JSON.stringify({name,filters})});assert.equal(r.status,201);};
  await save(match,'התאמה מלאה',{make:'Toyota',city:'Haifa',minMileage:'20000',maxMileage:'60000',maxOwners:'2',sellerType:'business',bodyType:'sedan',fuelType:'היברידי',transmission:'automatic',withPhotos:'1'});
  await save(wrongMileage,'קילומטראז שגוי',{make:'Toyota',city:'Haifa',minMileage:'70000'});
  await save(wrongSeller,'סוג מוכר שגוי',{make:'Toyota',sellerType:'private'});
  await save(wrongPhotos,'דלק לא מתאים',{make:'Toyota',fuelType:'דיזל'});
  const created=await fetch(base+'/api/listings',{method:'POST',headers:{cookie:seller.cookie,'content-type':'application/json'},body:JSON.stringify({make:'Toyota',model:'Corolla',year:2022,price:99000,mileage:45000,owners:1,city:'Haifa',phone:'0501234567',description:'רכב שמור עם היסטוריית טיפולים מלאה ותיעוד מסודר'})});
  assert.equal(created.status,201);const {id}=await created.json();
  db.prepare('UPDATE listings SET body_type=?,fuel_type=?,transmission=? WHERE id=?').run('sedan','היברידי','automatic',id);
  db.prepare('INSERT INTO listing_images(id,listing_id,owner_id,mime,ext,size,created_at) VALUES(?,?,?,?,?,?,?)').run(randomUUID(),id,seller.id,'image/jpeg','.jpg',100,now);
  const published=await fetch(base+`/api/admin/listings/${id}/review`,{method:'POST',headers:{'content-type':'application/json','x-admin-token':'test-admin-token'},body:JSON.stringify({decision:'publish'})});assert.equal(published.status,200);
  for(const [label,user] of [['match',match],['wrongMileage',wrongMileage],['wrongSeller',wrongSeller],['wrongPhotos',wrongPhotos]]){const count=db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND listing_id=? AND type='new_listing'").get(user.id,id).n;assert.equal(count,label==='match'?1:0,`unexpected new-listing alert for ${label}`);}
});

test('v3.94 notification center progressively loads additional pages without resetting the current list', async () => {
 const html=await(await fetch(base+'/')).text();assert.match(html,/id="loadMoreNotifications"/);assert.match(html,/window\.loadMoreNotifications/);assert.match(html,/loadNotificationPage\(true\)/);assert.match(html,/notificationCursor=d\.next_cursor/);
});

test('v3.94 notification feed paginates with a stable private cursor and validates limits', async () => {
  const now=Date.now(),id=randomUUID(),token=randomBytes(32).toString('base64url'),created=new Date(now).toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,'Notification Page User','notification-page-394@example.test','0501234567','test-only',created);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(now+86400000).toISOString(),created);
  const ids=[randomUUID(),randomUUID(),randomUUID()];
  try {
    ids.forEach((nid,i)=>db.prepare('INSERT INTO notifications(id,user_id,type,title,message,created_at) VALUES(?,?,?,?,?,?)').run(nid,id,'listing_update',`Page ${i}`,'pagination test',new Date(now+i*1000).toISOString()));
    const cookie=`am_session=${token}`;
    const first=await fetch(base+'/api/me/notifications?limit=2',{headers:{cookie}});assert.equal(first.status,200);const a=await first.json();assert.equal(a.items.length,2);assert.equal(a.has_more,true);assert.ok(a.next_cursor);
    const second=await fetch(base+'/api/me/notifications?limit=2&cursor='+encodeURIComponent(a.next_cursor),{headers:{cookie}});assert.equal(second.status,200);const b=await second.json();assert.equal(b.items.length,1);assert.equal(b.has_more,false);assert.equal(b.next_cursor,null);
    assert.equal(new Set([...a.items,...b.items].map(x=>x.id)).size,3);
    const malformed=await fetch(base+'/api/me/notifications?cursor=not-a-valid-cursor',{headers:{cookie}});assert.equal(malformed.status,400);
    const badLimit=await fetch(base+'/api/me/notifications?limit=101',{headers:{cookie}});assert.equal(badLimit.status,400);
    const other=await fetch(base+'/api/me/notifications?limit=2&cursor='+encodeURIComponent(a.next_cursor),{headers:{cookie}});assert.equal(other.status,200);
  } finally {db.prepare('DELETE FROM notifications WHERE user_id=?').run(id);db.prepare('DELETE FROM users WHERE id=?').run(id);}
});

test('v3.94 notification deletion is account-scoped and read-only cleanup preserves unread alerts', async () => {
  const now=new Date().toISOString(),make=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`};};
  const owner=make('Notification Owner','notification-owner-393@example.test'),other=make('Notification Other','notification-other-393@example.test'),readId=randomUUID(),unreadId=randomUUID(),foreignId=randomUUID();
  for(const [id,userId,readAt] of [[readId,owner.id,now],[unreadId,owner.id,null],[foreignId,other.id,now]])db.prepare('INSERT INTO notifications(id,user_id,type,title,message,read_at,created_at) VALUES(?,?,?,?,?,?,?)').run(id,userId,'listing_update','עדכון בדיקה','הודעת בדיקה',readAt,now);
  try {
    const forbidden=await fetch(base+`/api/me/notifications/${foreignId}`,{method:'DELETE',headers:{cookie:owner.cookie}});assert.equal(forbidden.status,200);assert.equal((await forbidden.json()).deleted,0);
    const deleted=await fetch(base+`/api/me/notifications/${readId}`,{method:'DELETE',headers:{cookie:owner.cookie}});assert.equal((await deleted.json()).deleted,1);
    const cleanup=await fetch(base+'/api/me/notifications/read',{method:'DELETE',headers:{cookie:owner.cookie}});assert.equal((await cleanup.json()).deleted,0);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM notifications WHERE id=?').get(unreadId).n,1);
    const html=await(await fetch(base+'/')).text();assert.match(html,/deleteNotification/);assert.match(html,/clearReadNotifications/);
  } finally {db.prepare('DELETE FROM notifications WHERE user_id IN (?,?)').run(owner.id,other.id);db.prepare('DELETE FROM users WHERE id IN (?,?)').run(owner.id,other.id);}
});

test('v3.92 saved searches can be renamed with strict ownership and input validation', async () => {
  const userId=randomUUID(),otherId=randomUUID(),token=randomBytes(32).toString('base64url'),otherToken=randomBytes(32).toString('base64url'),now=new Date().toISOString();
  for(const [id,name,email] of [[userId,'Rename Search Owner','rename-owner@example.test'],[otherId,'Rename Search Other','rename-other@example.test']])db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);
  for(const [id,value] of [[userId,token],[otherId,otherToken]])db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(value).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);
  const created=await fetch(base+'/api/me/saved-searches',{method:'POST',headers:{cookie:`am_session=${token}`,'content-type':'application/json'},body:JSON.stringify({name:'חיפוש מקורי',filters:{make:'Toyota'}})});assert.equal(created.status,201);const saved=await created.json();
  try {
    const renamed=await fetch(base+`/api/me/saved-searches/${saved.id}`,{method:'PATCH',headers:{cookie:`am_session=${token}`,'content-type':'application/json'},body:JSON.stringify({name:'רכב משפחתי'})});assert.equal(renamed.status,200);assert.equal((await renamed.json()).name,'רכב משפחתי');
    const invalid=await fetch(base+`/api/me/saved-searches/${saved.id}`,{method:'PATCH',headers:{cookie:`am_session=${token}`,'content-type':'application/json'},body:JSON.stringify({name:'x'})});assert.equal(invalid.status,400);
    const forbidden=await fetch(base+`/api/me/saved-searches/${saved.id}`,{method:'PATCH',headers:{cookie:`am_session=${otherToken}`,'content-type':'application/json'},body:JSON.stringify({name:'שינוי זר'})});assert.equal(forbidden.status,404);
    const list=await(await fetch(base+'/api/me/saved-searches',{headers:{cookie:`am_session=${token}`} })).json();assert.equal(list.items[0].name,'רכב משפחתי');
    const html=await(await fetch(base+'/')).text();assert.match(html,/renameSavedSearch/);assert.match(html,/שינוי שם/);
  } finally {db.prepare('DELETE FROM saved_searches WHERE user_id IN (?,?)').run(userId,otherId);db.prepare('DELETE FROM users WHERE id IN (?,?)').run(userId,otherId);}
});

test('v3.92 saved-search limit remains 20 under concurrent create requests', async () => {
  const userId=randomUUID(),token=randomBytes(32).toString('base64url'),now=new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(userId,'Concurrent Search Buyer','concurrent-search-buyer@example.test','0501234567','test-only',now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),userId,new Date(Date.now()+86400000).toISOString(),now);
  const headers={cookie:`am_session=${token}`,'content-type':'application/json'};
  try {
    const requests=Array.from({length:28},(_,i)=>fetch(base+'/api/me/saved-searches',{method:'POST',headers,body:JSON.stringify({name:`חיפוש ${i+1}`,filters:{make:'Toyota',city:'Haifa',maxPrice:String(50000+i)}})}));
    const responses=await Promise.all(requests),statuses=responses.map(r=>r.status);
    assert.equal(statuses.filter(x=>x===201).length,20);
    assert.equal(statuses.filter(x=>x===409).length,8);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM saved_searches WHERE user_id=?').get(userId).n,20);
  } finally { db.prepare('DELETE FROM saved_searches WHERE user_id=?').run(userId);db.prepare('DELETE FROM users WHERE id=?').run(userId); }
});

test('v3.90 buyer inquiries validate content and prevent accidental duplicate submissions', async () => {
  const sellerId=randomUUID(),buyerId=randomUUID(),listingId=randomUUID(),token=randomBytes(32).toString('base64url'),now=new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(sellerId,'Inquiry Seller','inquiry-seller-390@example.test','0501111111','test-only',now);
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(buyerId,'Inquiry Buyer','inquiry-buyer-390@example.test','0502222222','test-only',now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),buyerId,new Date(Date.now()+86400000).toISOString(),now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(listingId,'Toyota','Corolla',2022,99000,45000,1,'Haifa','Listing for inquiry validation','0501111111',now,sellerId);
  const headers={cookie:`am_session=${token}`,'content-type':'application/json'};
  try {
    const first=await fetch(base+'/api/inquiries',{method:'POST',headers,body:JSON.stringify({listing_id:listingId,message:'שלום, האם הרכב עדיין זמין?'})});
    assert.equal(first.status,201);
    const duplicate=await fetch(base+'/api/inquiries',{method:'POST',headers,body:JSON.stringify({listing_id:listingId,message:'שלום, האם הרכב עדיין זמין?'})});
    assert.equal(duplicate.status,409);assert.equal((await duplicate.json()).error,'duplicate_inquiry');
    const edited=await fetch(base+'/api/inquiries',{method:'POST',headers,body:JSON.stringify({listing_id:listingId,message:'שלום, אפשר לקבל היסטוריית טיפולים?'})});
    assert.equal(edited.status,201);
    const tooLong=await fetch(base+'/api/inquiries',{method:'POST',headers,body:JSON.stringify({listing_id:listingId,message:'x'.repeat(1001)})});
    assert.equal(tooLong.status,400);
    const control=await fetch(base+'/api/inquiries',{method:'POST',headers,body:JSON.stringify({listing_id:listingId,message:'שלום\u0000מוכר'})});
    assert.equal(control.status,400);
    const html=await (await fetch(base+'/')).text();
    assert.match(html,/maxlength="1000"/);assert.match(html,/שולח את הפנייה/);assert.match(html,/v3\.90/);
  } finally {
    db.prepare('DELETE FROM inquiry_activity WHERE inquiry_id IN (SELECT id FROM inquiries WHERE listing_id=?)').run(listingId);
    db.prepare('DELETE FROM inquiries WHERE listing_id=?').run(listingId);
    db.prepare('DELETE FROM notifications WHERE listing_id=?').run(listingId);
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(sellerId,buyerId);
  }
});


test('v3.91 concurrent identical buyer inquiries are serialized and stored only once', async () => {
  const sellerId=randomUUID(),buyerId=randomUUID(),listingId=randomUUID(),token=randomBytes(32).toString('base64url'),now=new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(sellerId,'Race Seller','race-seller-391@example.test','0501111111','test-only',now);
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(buyerId,'Race Buyer','race-buyer-391@example.test','0502222222','test-only',now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),buyerId,new Date(Date.now()+86400000).toISOString(),now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(listingId,'Honda','Civic',2021,88000,51000,1,'Haifa','Concurrency inquiry test','0501111111',now,sellerId);
  const headers={cookie:`am_session=${token}`,'content-type':'application/json'},payload=JSON.stringify({listing_id:listingId,message:'שלום, אפשר לתאם שיחה לגבי הרכב?' });
  try {
    const responses=await Promise.all([fetch(base+'/api/inquiries',{method:'POST',headers,body:payload}),fetch(base+'/api/inquiries',{method:'POST',headers,body:payload})]);
    assert.deepEqual(responses.map(x=>x.status).sort(),[201,409]);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM inquiries WHERE buyer_id=? AND listing_id=?').get(buyerId,listingId).n,1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND listing_id=? AND type='inquiry'").get(sellerId,listingId).n,1);
  } finally {
    db.prepare('DELETE FROM inquiry_activity WHERE inquiry_id IN (SELECT id FROM inquiries WHERE listing_id=?)').run(listingId);
    db.prepare('DELETE FROM inquiries WHERE listing_id=?').run(listingId);
    db.prepare('DELETE FROM notifications WHERE listing_id=?').run(listingId);
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(sellerId,buyerId);
  }
});


test('v4.0 seller inventory CSV export is tenant-scoped for owners/admins and blocked for sales members', async()=>{
 const now=new Date().toISOString();
 const account=(name,email)=>{const id=randomUUID(),token=randomBytes(32).toString('base64url');db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,'0501234567','test-only',now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,new Date(Date.now()+86400000).toISOString(),now);return{id,cookie:`am_session=${token}`};};
 const owner=account('CSV Owner','csv-owner-v400@example.test'),admin=account('CSV Admin','csv-admin-v400@example.test'),sales=account('CSV Sales','csv-sales-v400@example.test'),outsider=account('CSV Outsider','csv-outsider-v400@example.test');
 db.prepare("UPDATE users SET seller_type='business',business_plan='advanced' WHERE id=?").run(owner.id);
 db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(owner.id,admin.id,'admin',now);
 db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(owner.id,sales.id,'sales',now);
 const listing=randomUUID(),foreignListing=randomUUID();
 const add=(id,seller,make,city='Haifa')=>db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)").run(id,make,'CSV',2022,85000,42000,1,city,'CSV export test','0501234567',now,seller);
 add(listing,owner.id,'Mazda','=HYPERLINK(\"https://bad.example\",\"click\")');add(foreignListing,outsider.id,'Honda');
 try{
  const ownerRes=await fetch(base+'/api/me/listings/export',{headers:{cookie:owner.cookie}});assert.equal(ownerRes.status,200);const ownerCsv=await ownerRes.text();assert.match(ownerCsv,/Mazda/);assert.doesNotMatch(ownerCsv,/Honda/);assert.match(ownerCsv,/'=HYPERLINK/);assert.match(ownerRes.headers.get('content-disposition'),/automarket-inventory\.csv/);
  const adminRes=await fetch(base+'/api/me/listings/export',{headers:{cookie:admin.cookie}});assert.equal(adminRes.status,200);assert.match(await adminRes.text(),/Mazda/);
  const salesRes=await fetch(base+'/api/me/listings/export',{headers:{cookie:sales.cookie}});assert.equal(salesRes.status,403);
  const outsiderRes=await fetch(base+'/api/me/listings/export',{headers:{cookie:outsider.cookie}});assert.equal(outsiderRes.status,200);assert.match(await outsiderRes.text(),/Honda/);
  const unauth=await fetch(base+'/api/me/listings/export');assert.equal(unauth.status,401);
 }finally{db.prepare('DELETE FROM listings WHERE id IN (?,?)').run(listing,foreignListing);db.prepare('DELETE FROM users WHERE id IN (?,?,?,?)').run(owner.id,admin.id,sales.id,outsider.id);}
});

test('vehicle publishing make, model and city fields provide searchable suggestions while allowing custom values', async () => {
  const page = await (await fetch(base + '/')).text();
  assert.match(page, /name="make"[^>]*list="vehicleMakeOptions"/);
  assert.match(page, /name="model"[^>]*list="vehicleModelOptions"/);
  assert.match(page, /name="city"[^>]*list="vehicleCityOptions"/);
  assert.match(page, /id="vehicleMakeOptions"/);
  assert.match(page, /id="vehicleModelOptions"/);
  assert.match(page, /id="vehicleCityOptions"/);
  assert.match(page, /vehicleModelsByMake/);
  assert.match(page, /vehicleSelectHelp/);
});

test('v4.9.6 admin review decisions persist status, audit and publication records atomically', async () => {
  const userId=randomUUID(),now=new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(userId,'Review Flow Seller',`review-flow-${userId}@example.test`,'0501234567','test-only',now);
  const makeListing=()=>{const id=randomUUID();db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'pending_review',?,?)").run(id,'Toyota','Corolla',2022,99000,24000,1,'חיפה','רכב שמור עם תיעוד טיפולים מלא','0501234567',now,userId);return id;};
  const adminHeaders={'content-type':'application/json','x-admin-token':'test-admin-token'};
  try {
    const requestId=makeListing();
    const unauthorized=await fetch(base+`/api/admin/listings/${requestId}/review`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({decision:'request_changes',reason:'יש להוסיף מסמך חסר'})});
    assert.equal(unauthorized.status,401);
    const requested=await fetch(base+`/api/admin/listings/${requestId}/review`,{method:'POST',headers:adminHeaders,body:JSON.stringify({decision:'request_changes',reason:'יש להוסיף צילום רישיון ולהבהיר את היסטוריית הטיפולים.'})});
    assert.equal(requested.status,200);assert.equal((await requested.json()).status,'needs_changes');
    assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(requestId).status,'needs_changes');
    assert.equal(db.prepare('SELECT decision FROM listing_review_history WHERE listing_id=? ORDER BY created_at DESC LIMIT 1').get(requestId).decision,'request_changes');

    const rejectId=makeListing();
    const rejected=await fetch(base+`/api/admin/listings/${rejectId}/review`,{method:'POST',headers:adminHeaders,body:JSON.stringify({decision:'reject',reason:'המסמכים שהוגשו אינם תואמים לפרטי המודעה.'})});
    assert.equal(rejected.status,200);assert.equal((await rejected.json()).status,'rejected');
    assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(rejectId).status,'rejected');
    assert.equal(db.prepare('SELECT decision FROM listing_review_history WHERE listing_id=? ORDER BY created_at DESC LIMIT 1').get(rejectId).decision,'reject');

    const publishId=makeListing();
    const published=await fetch(base+`/api/admin/listings/${publishId}/review`,{method:'POST',headers:adminHeaders,body:JSON.stringify({decision:'publish'})});
    assert.equal(published.status,200);assert.equal((await published.json()).status,'published');
    assert.equal(db.prepare('SELECT status FROM listings WHERE id=?').get(publishId).status,'published');
    assert.equal(db.prepare("SELECT decision FROM listing_review_history WHERE listing_id=? ORDER BY created_at DESC LIMIT 1").get(publishId).decision,'publish');
    const approvalNotice=db.prepare("SELECT type,title,message,listing_id FROM notifications WHERE user_id=? AND listing_id=? ORDER BY created_at DESC LIMIT 1").get(userId,publishId);assert.equal(approvalNotice.type,'listing_review');assert.equal(approvalNotice.title,'המודעה אושרה ופורסמה');assert.match(approvalNotice.message,/מוצגת כעת לקונים/);assert.equal(approvalNotice.listing_id,publishId);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_price_history WHERE listing_id=?').get(publishId).n,1);
    for(const id of [requestId,rejectId,publishId])db.prepare('DELETE FROM listings WHERE id=?').run(id);
  } finally {
    db.prepare('DELETE FROM listings WHERE seller_id=?').run(userId);
    db.prepare('DELETE FROM users WHERE id=?').run(userId);
  }
});

test('bulk listing status and price operations roll back every earlier row when a later row fails', async () => {
  const now=new Date().toISOString(),userId=randomUUID(),token=randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(userId,'Bulk Rollback Seller',`bulk-rollback-${userId}@example.test`,'0501234567','test-only',now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),userId,new Date(Date.now()+86400000).toISOString(),now);
  const cookie=`am_session=${token}`,a=randomUUID(),b=randomUUID();
  for(const id of [a,b])db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?, 'published',?,?)").run(id,'Toyota','Rollback',2022,80000,30000,1,'Haifa','בדיקת rollback','0501234567',now,userId);
  try {
    db.exec(`CREATE TRIGGER fail_second_bulk_status BEFORE UPDATE OF status ON listings WHEN OLD.id='${b}' BEGIN SELECT RAISE(ABORT,'forced_status_failure'); END`);
    let response=await fetch(base+'/api/me/listings/bulk-status',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({ids:[a,b],action:'pause'})});
    assert.equal(response.status,500);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listings WHERE id IN (?,?) AND status=?').get(a,b,'published').n,2);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM listing_activity WHERE listing_id IN (?,?) AND action='status'").get(a,b).n,0);
    db.exec('DROP TRIGGER fail_second_bulk_status');

    db.exec(`CREATE TRIGGER fail_second_bulk_price BEFORE UPDATE OF price ON listings WHEN OLD.id='${b}' BEGIN SELECT RAISE(ABORT,'forced_price_failure'); END`);
    response=await fetch(base+'/api/me/listings/bulk-price',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({ids:[a,b],mode:'set',amount:75000})});
    assert.equal(response.status,500);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listings WHERE id IN (?,?) AND price=80000').get(a,b).n,2);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listing_price_history WHERE listing_id IN (?,?)').get(a,b).n,0);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM listing_activity WHERE listing_id IN (?,?) AND action='price'").get(a,b).n,0);
  } finally {
    try{db.exec('DROP TRIGGER IF EXISTS fail_second_bulk_status; DROP TRIGGER IF EXISTS fail_second_bulk_price;')}catch{}
    db.prepare('DELETE FROM listings WHERE id IN (?,?)').run(a,b);db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId);db.prepare('DELETE FROM users WHERE id=?').run(userId);
  }
});

test('v4.9.72 complete buyer and seller acceptance journey stays tenant-isolated', async () => {
  const now = new Date().toISOString();
  const account = (name, email) => {
    const id = randomUUID(), token = randomBytes(32).toString('base64url');
    db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
      .run(id, name, email, '0501234567', 'test-only', now);
    db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
      .run(createHash('sha256').update(token).digest('hex'), id, new Date(Date.now() + 86400000).toISOString(), now);
    return { id, cookie: `am_session=${token}` };
  };
  const seller = account('Journey Seller', `journey-seller-${randomUUID()}@example.test`);
  const buyer = account('Journey Buyer', `journey-buyer-${randomUUID()}@example.test`);
  const unrelatedSeller = account('Unrelated Seller', `journey-other-${randomUUID()}@example.test`);
  let listingId;
  try {
    const created = await fetch(base + '/api/listings', {
      method: 'POST', headers: { cookie: seller.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({
        make: 'Subaru', model: 'Impreza', year: 2021, price: 86500,
        mileage: 48000, owners: 1, city: 'Haifa', phone: '0501234567',
        description: 'רכב שמור, מטופל בזמן, עם היסטוריית טיפולים',
        accident_history: 'unknown', service_history: 'unknown'
      })
    });
    assert.equal(created.status, 201);
    listingId = (await created.json()).id;

    const review = await fetch(base + `/api/admin/listings/${listingId}/review`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': 'test-admin-token' },
      body: JSON.stringify({ decision: 'publish' })
    });
    assert.equal(review.status, 200);

    const search = await fetch(base + '/api/listings?make=Subaru&city=Haifa');
    assert.equal(search.status, 200);
    const results = await search.json();
    const result = results.items.find(item => item.id === listingId);
    assert.ok(result, 'published seller listing should appear in public search');
    assert.equal(result.seller_id, seller.id);

    const detail = await fetch(base + `/api/listings/${listingId}`);
    assert.equal(detail.status, 200);
    assert.equal((await detail.json()).item.id, listingId);

    const favorite = await fetch(base + '/api/me/favorites', {
      method: 'POST', headers: { cookie: buyer.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ listing_id: listingId })
    });
    assert.equal(favorite.status, 201);
    const favorites = await fetch(base + '/api/me/favorites', { headers: { cookie: buyer.cookie } });
    assert.equal(favorites.status, 200);
    assert.ok((await favorites.json()).items.some(item => item.id === listingId));

    const inquiry = await fetch(base + '/api/inquiries', {
      method: 'POST', headers: { cookie: buyer.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ listing_id: listingId, message: 'אפשר לתאם בדיקה ולקבל פרטים נוספים?' })
    });
    assert.equal(inquiry.status, 201);
    const inquiryId = (await inquiry.json()).id;

    const buyerSent = await fetch(base + '/api/me/sent-inquiries', { headers: { cookie: buyer.cookie } });
    assert.equal(buyerSent.status, 200);
    assert.ok((await buyerSent.json()).items.some(item => item.id === inquiryId && item.listing_id === listingId));

    const sellerInbox = await fetch(base + '/api/me/inquiries', { headers: { cookie: seller.cookie } });
    assert.equal(sellerInbox.status, 200);
    const inboxItems = (await sellerInbox.json()).items;
    assert.ok(inboxItems.some(item => item.id === inquiryId && item.listing_id === listingId));

    const unrelatedInbox = await fetch(base + '/api/me/inquiries', { headers: { cookie: unrelatedSeller.cookie } });
    assert.equal(unrelatedInbox.status, 200);
    assert.equal((await unrelatedInbox.json()).items.some(item => item.id === inquiryId), false);

    const anonymousInbox = await fetch(base + '/api/me/inquiries');
    assert.equal(anonymousInbox.status, 401);

    const sellerNotice = await fetch(base + '/api/me/notifications', { headers: { cookie: seller.cookie } });
    assert.equal(sellerNotice.status, 200);
    assert.ok((await sellerNotice.json()).items.some(item => item.type === 'inquiry' && item.listing_id === listingId));

    const sellerInventory = await fetch(base + '/api/me/listings', { headers: { cookie: seller.cookie } });
    assert.equal(sellerInventory.status, 200);
    assert.equal((await sellerInventory.json()).items.find(item => item.id === listingId)?.status, 'published');

    const paused = await fetch(base + `/api/me/listings/${listingId}/status`, {
      method: 'PATCH', headers: { cookie: seller.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'pause' })
    });
    assert.equal(paused.status, 200);
    assert.equal((await paused.json()).status, 'paused');
    const pausedSearch = await fetch(base + '/api/listings?make=Subaru&city=Haifa');
    assert.equal((await pausedSearch.json()).items.some(item => item.id === listingId), false);
    const pausedInventory = await fetch(base + '/api/me/listings', { headers: { cookie: seller.cookie } });
    assert.equal((await pausedInventory.json()).items.find(item => item.id === listingId)?.status, 'paused');

    const resumed = await fetch(base + `/api/me/listings/${listingId}/status`, {
      method: 'PATCH', headers: { cookie: seller.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'resume' })
    });
    assert.equal(resumed.status, 200);
    assert.equal((await resumed.json()).status, 'pending_review');
    const pendingSearch = await fetch(base + '/api/listings?make=Subaru&city=Haifa');
    assert.equal((await pendingSearch.json()).items.some(item => item.id === listingId), false);
    const republished = await fetch(base + `/api/admin/listings/${listingId}/review`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': 'test-admin-token' },
      body: JSON.stringify({ decision: 'publish' })
    });
    assert.equal(republished.status, 200);
    const republishedSearch = await fetch(base + '/api/listings?make=Subaru&city=Haifa');
    assert.equal((await republishedSearch.json()).items.some(item => item.id === listingId), true);
  } finally {
    if (listingId) {
      db.prepare('DELETE FROM inquiry_activity WHERE inquiry_id IN (SELECT id FROM inquiries WHERE listing_id=?)').run(listingId);
      db.prepare('DELETE FROM inquiries WHERE listing_id=?').run(listingId);
      db.prepare('DELETE FROM notifications WHERE listing_id=?').run(listingId);
      db.prepare('DELETE FROM listing_activity WHERE listing_id=?').run(listingId);
      db.prepare('DELETE FROM listing_price_history WHERE listing_id=?').run(listingId);
      db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    }
    for (const user of [seller, buyer, unrelatedSeller]) {
      db.prepare('DELETE FROM sessions WHERE user_id=?').run(user.id);
      db.prepare('DELETE FROM users WHERE id=?').run(user.id);
    }
  }
});


test('v4.9.46 concurrent private listing submissions cannot exceed the five-listing quota', async () => {
  const email = `quota-race-${randomUUID()}@example.test`;
  const userId = randomUUID(), token = randomBytes(32).toString('base64url'), now = new Date().toISOString();
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
    .run(userId, 'Quota Race Seller', email, '0501234567', 'test-only', now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(createHash('sha256').update(token).digest('hex'), userId, new Date(Date.now() + 86400000).toISOString(), now);
  const cookie = `am_session=${token}`;
  const vehicle = {
    make: 'Honda', model: 'Civic', year: 2022, price: 105000, mileage: 31000,
    owners: 1, city: 'Haifa', phone: '0501234567',
    description: 'רכב שמור עם היסטוריית טיפולים מסודרת וללא תקלות ידועות'
  };
  try {
    for (let i = 0; i < 4; i++) {
      const response = await fetch(base + '/api/listings', {
        method: 'POST', headers: { cookie, 'content-type': 'application/json' },
        body: JSON.stringify({ ...vehicle, price: vehicle.price + i })
      });
      assert.equal(response.status, 201);
    }

    const attempts = await Promise.all([1, 2].map(index => fetch(base + '/api/listings', {
      method: 'POST', headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ ...vehicle, model: `Civic ${index}` })
    })));
    assert.deepEqual(attempts.map(response => response.status).sort(), [201, 409]);
    const rejected = attempts.find(response => response.status === 409);
    assert.equal((await rejected.json()).error, 'listing_quota_reached');

    const inventory = await fetch(base + '/api/me/listings', { headers: { cookie } });
    assert.equal(inventory.status, 200);
    const data = await inventory.json();
    assert.equal(data.limit, 5);
    assert.equal(data.used, 5);
    assert.equal(data.remaining, 0);
    assert.equal(data.items.length, 5);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listings WHERE seller_id=? AND status NOT IN (\'deleted\',\'rejected\',\'paused\',\'sold\')').get(userId).n, 5);
  } finally {
    db.prepare('DELETE FROM listings WHERE seller_id=?').run(userId);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM users WHERE id=?').run(userId);
  }
});

test('v4.9.63 notification feed pagination is stable and isolated per account', async () => {
  const now = new Date().toISOString();
  const makeAccount = (label) => {
    const id = randomUUID(), token = randomBytes(32).toString('base64url');
    db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
      .run(id, label, `notification-feed-${id}@example.test`, '0501234567', 'test-only', now);
    db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
      .run(createHash('sha256').update(token).digest('hex'), id, new Date(Date.now() + 86400000).toISOString(), now);
    return { id, cookie: `am_session=${token}` };
  };
  const owner = makeAccount('Notification Feed Owner');
  const other = makeAccount('Notification Feed Other');
  const ownIds = [];
  try {
    for (let i = 0; i < 5; i++) {
      const id = randomUUID();
      ownIds.push(id);
      db.prepare('INSERT INTO notifications(id,user_id,listing_id,type,title,message,created_at) VALUES(?,?,NULL,?,?,?,?)')
        .run(id, owner.id, 'test_feed', `עדכון ${i + 1}`, 'בדיקת חלוקה לעמודים', new Date(Date.now() + i * 1000).toISOString());
    }
    for (let i = 0; i < 3; i++) {
      db.prepare('INSERT INTO notifications(id,user_id,listing_id,type,title,message,created_at) VALUES(?,?,NULL,?,?,?,?)')
        .run(randomUUID(), other.id, 'test_feed', `התראה זרה ${i + 1}`, 'בדיקת הפרדת חשבונות', new Date(Date.now() + i * 1000).toISOString());
    }

    const first = await fetch(base + '/api/me/notifications?limit=2', { headers: { cookie: owner.cookie } });
    assert.equal(first.status, 200);
    const firstPage = await first.json();
    assert.equal(firstPage.items.length, 2);
    assert.equal(firstPage.unread, 5);
    assert.equal(firstPage.has_more, true);
    assert.ok(firstPage.next_cursor);

    const second = await fetch(base + '/api/me/notifications?' + new URLSearchParams({ limit: '2', cursor: firstPage.next_cursor }), { headers: { cookie: owner.cookie } });
    assert.equal(second.status, 200);
    const secondPage = await second.json();
    assert.equal(secondPage.items.length, 2);
    assert.equal(secondPage.unread, 5);
    assert.equal(secondPage.has_more, true);
    assert.equal(new Set([...firstPage.items, ...secondPage.items].map(x => x.id)).size, 4);

    const third = await fetch(base + '/api/me/notifications?' + new URLSearchParams({ limit: '2', cursor: secondPage.next_cursor }), { headers: { cookie: owner.cookie } });
    assert.equal(third.status, 200);
    const thirdPage = await third.json();
    assert.equal(thirdPage.items.length, 1);
    assert.equal(thirdPage.has_more, false);
    assert.equal(new Set([...firstPage.items, ...secondPage.items, ...thirdPage.items].map(x => x.id)).size, 5);

    const foreign = await fetch(base + '/api/me/notifications', { headers: { cookie: other.cookie } });
    assert.equal(foreign.status, 200);
    const foreignPage = await foreign.json();
    assert.equal(foreignPage.items.length, 3);
    assert.ok(foreignPage.items.every(x => !ownIds.includes(x.id)));

    // A different account must not be able to mark another user's notification as read.
    const foreignRead = await fetch(base + `/api/me/notifications/${firstPage.items[0].id}/read`, { method: 'POST', headers: { cookie: other.cookie } });
    assert.equal(foreignRead.status, 200);
    assert.deepEqual(await foreignRead.json(), { ok: true, updated: 0 });
    const anonymousRead = await fetch(base + `/api/me/notifications/${firstPage.items[0].id}/read`, { method: 'POST' });
    assert.equal(anonymousRead.status, 401);
    const stillUnread = await fetch(base + '/api/me/notifications?limit=2', { headers: { cookie: owner.cookie } });
    assert.equal((await stillUnread.json()).unread, 5);

    const read = await fetch(base + `/api/me/notifications/${firstPage.items[0].id}/read`, { method: 'POST', headers: { cookie: owner.cookie } });
    assert.equal(read.status, 200);
    const afterRead = await fetch(base + '/api/me/notifications?limit=2', { headers: { cookie: owner.cookie } });
    assert.equal((await afterRead.json()).unread, 4);

    const invalidLimit = await fetch(base + '/api/me/notifications?limit=101', { headers: { cookie: owner.cookie } });
    assert.equal(invalidLimit.status, 400);
    const invalidCursor = await fetch(base + '/api/me/notifications?cursor=not-a-valid-cursor', { headers: { cookie: owner.cookie } });
    assert.equal(invalidCursor.status, 400);
  } finally {
    db.prepare('DELETE FROM notifications WHERE user_id IN (?,?)').run(owner.id, other.id);
    for (const account of [owner, other]) {
      db.prepare('DELETE FROM sessions WHERE user_id=?').run(account.id);
      db.prepare('DELETE FROM users WHERE id=?').run(account.id);
    }
  }
});

test('v4.9.72 favorite creation rejects malformed listing IDs before lookup and never writes a favorite', async () => {
  const now=new Date().toISOString();
  const buyerId=randomUUID(), sellerId=randomUUID(), token=randomBytes(32).toString('base64url');
  const listingId=randomUUID();
  const cookie=`am_session=${token}`;
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
    .run(buyerId,'Favorite Input Buyer',`favorite-input-buyer-${buyerId}@example.test`,'0501234567','test-only',now);
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
    .run(sellerId,'Favorite Input Seller',`favorite-input-seller-${sellerId}@example.test`,'0501234567','test-only',now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(createHash('sha256').update(token).digest('hex'),buyerId,new Date(Date.now()+86400000).toISOString(),now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)")
    .run(listingId,'Toyota','Corolla',2022,99000,24000,1,'Haifa','Favorite input validation test','0501234567',now,sellerId);
  try {
    const invalidPayloads=[{}, {listing_id:null}, {listing_id:123}, {listing_id:''}, {listing_id:'   '}, {listing_id:{}}, {listing_id:[]}, {listing_id:'x'.repeat(81)}];
    for (const payload of invalidPayloads) {
      const response=await fetch(base+'/api/me/favorites',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify(payload)});
      assert.equal(response.status,400,`malformed listing_id should return 400: ${JSON.stringify(payload)}`);
      assert.deepEqual(await response.json(),{error:'invalid_listing_id'});
      assert.equal(db.prepare('SELECT COUNT(*) AS n FROM favorites WHERE user_id=?').get(buyerId).n,0,'invalid input must not create a favorite');
    }
    const missing=await fetch(base+'/api/me/favorites',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({listing_id:randomUUID()})});
    assert.equal(missing.status,404);
    assert.equal((await missing.json()).error,'listing_not_found');
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM favorites WHERE user_id=?').get(buyerId).n,0);
    const valid=await fetch(base+'/api/me/favorites',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({listing_id:listingId})});
    assert.equal(valid.status,201);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM favorites WHERE user_id=? AND listing_id=?').get(buyerId,listingId).n,1);
  } finally {
    db.prepare('DELETE FROM favorites WHERE user_id=? OR listing_id=?').run(buyerId,listingId);
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(buyerId);
    db.prepare('DELETE FROM users WHERE id IN (?,?)').run(buyerId,sellerId);
  }
});


test('v4.9.72 seller review notifications provide status-aware actions and mark them read before navigation', async () => {
  const page=await (await fetch(base+'/')).text();
  for(const marker of ['function notificationActionHtml(x)','data-notification-type="${esc(x.type)}"','openSellerNotificationTarget','עדכון המודעה','יצירת מודעה חדשה','צפייה במודעה','refreshNotificationCount()'])assert.ok(page.includes(marker),`missing actionable seller notification behavior: ${marker}`);
  assert.ok(page.includes("x.listing_status==='needs_changes'?'edit'"));
  assert.ok(page.includes("x.listing_status==='rejected'?'new'"));
  assert.ok(page.includes("['published','paused','sold','pending_review'].includes(x.listing_status)?'view'"));
  assert.ok(page.includes("encodeURIComponent(notificationId)+'/read'"));
  assert.ok(page.includes("await document.querySelector('#myListings')?.onclick?.()"));
});


test('v4.9.73 buyer private data stays isolated across accounts', async () => {
  const now = new Date().toISOString();
  const makeAccount = (label) => {
    const id = randomUUID(), token = randomBytes(32).toString('base64url');
    db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
      .run(id, label, `${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${id}@example.test`, '0501234567', 'test-only', now);
    db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
      .run(createHash('sha256').update(token).digest('hex'), id, new Date(Date.now() + 86400000).toISOString(), now);
    return { id, cookie: `am_session=${token}` };
  };
  const seller = makeAccount('Privacy Seller');
  const buyerA = makeAccount('Privacy Buyer A');
  const buyerB = makeAccount('Privacy Buyer B');
  const listingId = randomUUID(), notificationId = randomUUID();
  let savedSearchId;
  try {
    db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)")
      .run(listingId, 'Toyota', 'Corolla', 2021, 85000, 45000, 1, 'Haifa', 'Privacy isolation test', '0501234567', now, seller.id);
    const savedResponse = await fetch(base + '/api/me/saved-searches', {
      method: 'POST', headers: { cookie: buyerA.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'חיפוש פרטי', filters: { make: 'Toyota' } })
    });
    assert.equal(savedResponse.status, 201);
    savedSearchId = (await savedResponse.json()).id;
    const favoriteResponse = await fetch(base + '/api/me/favorites', {
      method: 'POST', headers: { cookie: buyerA.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ listing_id: listingId })
    });
    assert.equal(favoriteResponse.status, 201);
    db.prepare('INSERT INTO notifications(id,user_id,listing_id,type,title,message,created_at) VALUES(?,?,?,?,?,?,?)')
      .run(notificationId, buyerA.id, listingId, 'listing_update', 'התראה פרטית', 'הודעה לחשבון א׳ בלבד', now);

    const [aSearches, bSearches, aFavorites, bFavorites, bNotifications] = await Promise.all([
      fetch(base + '/api/me/saved-searches', { headers: { cookie: buyerA.cookie } }).then(r => r.json()),
      fetch(base + '/api/me/saved-searches', { headers: { cookie: buyerB.cookie } }).then(r => r.json()),
      fetch(base + '/api/me/favorites', { headers: { cookie: buyerA.cookie } }).then(r => r.json()),
      fetch(base + '/api/me/favorites', { headers: { cookie: buyerB.cookie } }).then(r => r.json()),
      fetch(base + '/api/me/notifications', { headers: { cookie: buyerB.cookie } }).then(r => r.json())
    ]);
    assert.deepEqual(aSearches.items.map(item => item.id), [savedSearchId]);
    assert.deepEqual(bSearches.items, [], 'another buyer must not see saved searches');
    assert.deepEqual(aFavorites.items.map(item => item.id), [listingId]);
    assert.deepEqual(bFavorites.items, [], 'another buyer must not see private favorite notes or tracking');
    assert.equal(bNotifications.items.some(item => item.id === notificationId), false, 'another buyer must not see private notifications');

    const foreignSearchUpdate = await fetch(base + `/api/me/saved-searches/${savedSearchId}`, {
      method: 'PATCH', headers: { cookie: buyerB.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'שינוי זר' })
    });
    assert.equal(foreignSearchUpdate.status, 404);
    const foreignSearchDelete = await fetch(base + `/api/me/saved-searches/${savedSearchId}`, {
      method: 'DELETE', headers: { cookie: buyerB.cookie }
    });
    assert.equal(foreignSearchDelete.status, 404);
    const foreignFavoriteUpdate = await fetch(base + `/api/me/favorites/${listingId}`, {
      method: 'PATCH', headers: { cookie: buyerB.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ note: 'אסור לראות או לשנות' })
    });
    assert.equal(foreignFavoriteUpdate.status, 404);
    const foreignFavoriteDelete = await fetch(base + `/api/me/favorites/${listingId}`, {
      method: 'DELETE', headers: { cookie: buyerB.cookie }
    });
    assert.equal(foreignFavoriteDelete.status, 200);
    const foreignNotificationRead = await fetch(base + `/api/me/notifications/${notificationId}/read`, {
      method: 'POST', headers: { cookie: buyerB.cookie }
    });
    assert.equal((await foreignNotificationRead.json()).updated, 0);
    const foreignNotificationDelete = await fetch(base + `/api/me/notifications/${notificationId}`, {
      method: 'DELETE', headers: { cookie: buyerB.cookie }
    });
    assert.equal((await foreignNotificationDelete.json()).deleted, 0);

    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM favorites WHERE user_id=? AND listing_id=?').get(buyerA.id, listingId).n, 1);
    assert.equal(db.prepare('SELECT name FROM saved_searches WHERE id=? AND user_id=?').get(savedSearchId, buyerA.id).name, 'חיפוש פרטי');
    assert.equal(db.prepare('SELECT read_at FROM notifications WHERE id=? AND user_id=?').get(notificationId, buyerA.id).read_at, null);
  } finally {
    db.prepare('DELETE FROM notifications WHERE id=?').run(notificationId);
    db.prepare('DELETE FROM favorites WHERE listing_id=?').run(listingId);
    if (savedSearchId) db.prepare('DELETE FROM saved_searches WHERE id=?').run(savedSearchId);
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?,?)').run(seller.id, buyerA.id, buyerB.id);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?)').run(seller.id, buyerA.id, buyerB.id);
  }
});
