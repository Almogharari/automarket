import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { randomBytes, randomUUID, createHash } from 'node:crypto';

let server, db, base, temp;
before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-saved-search-notices-'));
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

test('new-listing alerts use the same all-token search semantics as public search', async () => {
  const buyerId = randomUUID(), sellerId = randomUUID(), listingId = randomUUID(), searchId = randomUUID();
  const now = new Date().toISOString();
  const adminId = randomUUID(), salesId = randomUUID();
  const token = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  for (const [id,name] of [[buyerId,'Search Buyer'],[sellerId,'Search Seller'],[adminId,'Search Business Admin'],[salesId,'Search Business Sales']]) {
    db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)')
      .run(id,name,`saved-search-${id}@example.test`,'0501234567','test-only',now);
  }
  db.prepare("UPDATE users SET seller_type='business' WHERE id=?").run(sellerId);
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(sellerId,adminId,'admin',now);
  db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(sellerId,salesId,'sales',now);
  db.prepare('INSERT INTO saved_searches(id,user_id,name,filters_json,alert_enabled,created_at,updated_at) VALUES(?,?,?,?,1,?,?)').run(randomUUID(),adminId,'חיפוש מנהל',JSON.stringify({q:'Toyota'}),now,now);
  db.prepare('INSERT INTO saved_searches(id,user_id,name,filters_json,alert_enabled,created_at,updated_at) VALUES(?,?,?,?,1,?,?)').run(randomUUID(),salesId,'חיפוש מכירות',JSON.stringify({q:'Toyota'}),now,now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(tokenHash,buyerId,new Date(Date.now()+86400000).toISOString(),now);
  db.prepare('INSERT INTO saved_searches(id,user_id,name,filters_json,alert_enabled,created_at,updated_at) VALUES(?,?,?,?,1,?,?)')
    .run(searchId,buyerId,'טויוטה עם מצלמה',JSON.stringify({q:'Toyota חֵיפָה מצלמת'}),now,now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'pending_review',?,?)")
    .run(listingId,'Toyota','Corolla',2022,99000,24000,1,'חיפה','רכב משפחתי שמור עם מצלמת רוורס','0501234567',now,sellerId);
  const nonMatchId=randomUUID();
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'pending_review',?,?)")
    .run(nonMatchId,'Toyota','Yaris',2021,72000,50000,2,'תל אביב','רכב שמור ללא תוספות','0501234567',now,sellerId);
  try {
    const response = await fetch(`${base}/api/admin/listings/${listingId}/review`, {
      method:'POST',
      headers:{'x-admin-token':'test-admin-token','content-type':'application/json'},
      body:JSON.stringify({decision:'publish'})
    });
    assert.equal(response.status,200);
    assert.equal((await response.json()).search_notified,1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE listing_id=? AND user_id IN (?,?) AND type='new_listing'").get(listingId,adminId,salesId).n, 0,
      'business team members do not receive buyer alerts for their own tenant listing');
    const notice=db.prepare("SELECT type,message FROM notifications WHERE user_id=? AND listing_id=?").get(buyerId,listingId);
    assert.equal(notice.type,'new_listing');
    assert.match(notice.message,/טויוטה עם מצלמה/);
    const nonMatchResponse=await fetch(`${base}/api/admin/listings/${nonMatchId}/review`,{method:'POST',headers:{'x-admin-token':'test-admin-token','content-type':'application/json'},body:JSON.stringify({decision:'publish'})});
    assert.equal(nonMatchResponse.status,200);
    assert.equal((await nonMatchResponse.json()).search_notified,0);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND listing_id=? AND type='new_listing'").get(buyerId,nonMatchId).n,0);
  } finally {
    db.prepare('DELETE FROM listings WHERE id IN (?,?)').run(listingId,nonMatchId);
    db.prepare('DELETE FROM saved_searches WHERE user_id IN (?,?,?)').run(buyerId,adminId,salesId);
    db.prepare('DELETE FROM seller_team_members WHERE owner_id=? AND user_id IN (?,?)').run(sellerId,adminId,salesId);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?,?)').run(buyerId,adminId,salesId);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?,?)').run(buyerId,sellerId,adminId,salesId);
  }
});


test('saved search filters can be updated by their owner and reject invalid ranges', async () => {
  const userId=randomUUID(),otherId=randomUUID(),searchId=randomUUID(),now=new Date().toISOString(),token=randomBytes(32).toString('base64url'),otherToken=randomBytes(32).toString('base64url');
  const tokenHash=createHash('sha256').update(token).digest('hex'),otherTokenHash=createHash('sha256').update(otherToken).digest('hex');
  for(const [id,name] of [[userId,'Owner'],[otherId,'Other']])db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,`saved-update-${id}@example.test`,'0501234567','test-only',now);
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(tokenHash,userId,new Date(Date.now()+86400000).toISOString(),now);db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(otherTokenHash,otherId,new Date(Date.now()+86400000).toISOString(),now);
  db.prepare('INSERT INTO saved_searches(id,user_id,name,filters_json,alert_enabled,created_at,updated_at) VALUES(?,?,?,?,1,?,?)').run(searchId,userId,'חיפוש ישן',JSON.stringify({make:'Toyota'}),now,now);
  const headers={'content-type':'application/json',cookie:`am_session=${token}`};
  try{
    const updated=await fetch(`${base}/api/me/saved-searches/${searchId}`,{method:'PATCH',headers,body:JSON.stringify({filters:{make:'Honda',minYear:'2020',maxPrice:'90000'}})});
    assert.equal(updated.status,200);
    assert.deepEqual((await updated.json()).filters,{make:'Honda',maxPrice:'90000',minYear:'2020'});
    const stored=JSON.parse(db.prepare('SELECT filters_json FROM saved_searches WHERE id=?').get(searchId).filters_json);
    assert.deepEqual(stored,{make:'Honda',maxPrice:'90000',minYear:'2020'});
    const invalid=await fetch(`${base}/api/me/saved-searches/${searchId}`,{method:'PATCH',headers,body:JSON.stringify({filters:{minYear:'2024',maxYear:'2020'}})});
    assert.equal(invalid.status,400);
    const forbidden=await fetch(`${base}/api/me/saved-searches/${searchId}`,{method:'PATCH',headers:{'content-type':'application/json',cookie:`am_session=${otherToken}`},body:JSON.stringify({name:'גישה זרה'})});
    assert.equal(forbidden.status,404);
    const renamed=await fetch(`${base}/api/me/saved-searches/${searchId}`,{method:'PATCH',headers,body:JSON.stringify({name:'חיפוש Honda מעודכן',alert_enabled:false})});
    assert.equal(renamed.status,200);
    assert.deepEqual(await renamed.json(),{ok:true,name:'חיפוש Honda מעודכן',alert_enabled:false});
    const state=db.prepare('SELECT name,alert_enabled FROM saved_searches WHERE id=?').get(searchId);
    assert.equal(state.name,'חיפוש Honda מעודכן');
    assert.equal(state.alert_enabled,0);
    const invalidAlert=await fetch(`${base}/api/me/saved-searches/${searchId}`,{method:'PATCH',headers,body:JSON.stringify({alert_enabled:'false'})});
    assert.equal(invalidAlert.status,400);
    const empty=await fetch(`${base}/api/me/saved-searches/${searchId}`,{method:'PATCH',headers,body:JSON.stringify({filters:{}})});
    assert.equal(empty.status,400);
    const unchanged=JSON.parse(db.prepare('SELECT filters_json FROM saved_searches WHERE id=?').get(searchId).filters_json);
    assert.deepEqual(unchanged,{make:'Honda',maxPrice:'90000',minYear:'2020'});
    const anonymous=await fetch(`${base}/api/me/saved-searches/${searchId}`,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({name:'ללא התחברות'})});
    assert.equal(anonymous.status,401);
  }finally{db.prepare('DELETE FROM saved_searches WHERE id=?').run(searchId);db.prepare('DELETE FROM sessions WHERE user_id IN (?,?)').run(userId,otherId);db.prepare('DELETE FROM users WHERE id IN (?,?)').run(userId,otherId);}
});


test('saved-search alerts respect pause settings, stay account-scoped and are not duplicated', async () => {
  const now=new Date().toISOString(),sellerId=randomUUID(),buyerId=randomUUID(),pausedId=randomUUID(),searchId=randomUUID(),pausedSearchId=randomUUID(),listingId=randomUUID();
  const tokenFor=()=>{const token=randomBytes(32).toString('base64url');return {token,hash:createHash('sha256').update(token).digest('hex')};};
  const buyerSession=tokenFor(),pausedSession=tokenFor();
  for(const [id,name] of [[sellerId,'Saved Alert Seller'],[buyerId,'Saved Alert Buyer'],[pausedId,'Paused Alert Buyer']])db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,'saved-alert-'+id+'@example.test','0501234567','test-only',now);
  for(const [id,s] of [[buyerId,buyerSession],[pausedId,pausedSession]])db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(s.hash,id,new Date(Date.now()+86400000).toISOString(),now);
  db.prepare('INSERT INTO saved_searches(id,user_id,name,filters_json,alert_enabled,created_at,updated_at) VALUES(?,?,?,?,1,?,?)').run(searchId,buyerId,'Toyota Haifa',JSON.stringify({make:'Toyota',city:'חיפה'}),now,now);
  db.prepare('INSERT INTO saved_searches(id,user_id,name,filters_json,alert_enabled,created_at,updated_at) VALUES(?,?,?,?,0,?,?)').run(pausedSearchId,pausedId,'Paused Toyota',JSON.stringify({make:'Toyota'}),now,now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'pending_review',?,?)").run(listingId,'Toyota','Corolla',2023,105000,18000,1,'חיפה','רכב שמור','0501234567',now,sellerId);
  const adminHeaders={'x-admin-token':'test-admin-token','content-type':'application/json'};
  try{
    const ownList=await (await fetch(base+'/api/me/saved-searches',{headers:{cookie:'am_session='+buyerSession.token}})).json();
    assert.deepEqual(ownList.items.map(x=>x.id),[searchId],'an account lists only its own saved searches');
    const pausedList=await (await fetch(base+'/api/me/saved-searches',{headers:{cookie:'am_session='+pausedSession.token}})).json();
    assert.deepEqual(pausedList.items.map(x=>x.id),[pausedSearchId],'another account cannot see the first account saved search');
    const foreignDelete=await fetch(base+'/api/me/saved-searches/'+searchId,{method:'DELETE',headers:{cookie:'am_session='+pausedSession.token}});
    assert.equal(foreignDelete.status,404);
    assert.ok(db.prepare('SELECT id FROM saved_searches WHERE id=? AND user_id=?').get(searchId,buyerId),'foreign deletion leaves the owner search intact');
    const published=await fetch(base+'/api/admin/listings/'+listingId+'/review',{method:'POST',headers:adminHeaders,body:JSON.stringify({decision:'publish'})});
    assert.equal(published.status,200);
    assert.equal((await published.json()).search_notified,1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND listing_id=? AND type='new_listing'").get(buyerId,listingId).n,1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND listing_id=? AND type='new_listing'").get(pausedId,listingId).n,0,'paused saved searches do not notify');
    const repeat=await fetch(base+'/api/admin/listings/'+listingId+'/review',{method:'POST',headers:adminHeaders,body:JSON.stringify({decision:'publish'})});
    assert.notEqual(repeat.status,200,'a listing already published cannot be approved again');
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND listing_id=? AND type='new_listing'").get(buyerId,listingId).n,1,'repeat moderation cannot duplicate a new-listing alert');
    const deleted=await fetch(base+'/api/me/saved-searches/'+searchId,{method:'DELETE',headers:{cookie:'am_session='+buyerSession.token}});
    assert.equal(deleted.status,200);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM saved_searches WHERE id=?').get(searchId).n,0);
  }finally{
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM saved_searches WHERE id IN (?,?)').run(searchId,pausedSearchId);
    db.prepare('DELETE FROM sessions WHERE user_id IN (?,?)').run(buyerId,pausedId);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?)').run(sellerId,buyerId,pausedId);
  }
});

test('price-drop alerts reach only favoriting buyers with price alerts enabled', async () => {
  const now=new Date().toISOString(),older=new Date(Date.now()-60000).toISOString(),sellerId=randomUUID(),buyerId=randomUUID(),mutedId=randomUUID(),otherId=randomUUID(),listingId=randomUUID();
  for(const [id,name] of [[sellerId,'Price Drop Seller'],[buyerId,'Price Drop Buyer'],[mutedId,'Muted Price Buyer'],[otherId,'Unrelated Buyer']])db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,'price-drop-'+id+'@example.test','0501234567','test-only',now);
  db.prepare("INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,status,created_at,seller_id) VALUES(?,?,?,?,?,?,?,?,?,?,'pending_review',?,?)").run(listingId,'Hyundai','Ioniq',2022,100000,30000,1,'חיפה','רכב לדוגמה','0501234567',now,sellerId);
  db.prepare('INSERT INTO listing_price_history(id,listing_id,old_price,new_price,recorded_at) VALUES(?,?,?,?,?)').run(randomUUID(),listingId,130000,120000,older);
  db.prepare('INSERT INTO favorites(user_id,listing_id,created_at,target_price) VALUES(?,?,?,?)').run(buyerId,listingId,now,105000);
  db.prepare('INSERT INTO favorites(user_id,listing_id,created_at,target_price) VALUES(?,?,?,?)').run(mutedId,listingId,now,105000);
  db.prepare('INSERT INTO notification_preferences(user_id,new_listings,price_drops,listing_updates,inquiries,updated_at) VALUES(?,1,0,1,1,?)').run(mutedId,now);
  try{
    const response=await fetch(base+'/api/admin/listings/'+listingId+'/review',{method:'POST',headers:{'x-admin-token':'test-admin-token','content-type':'application/json'},body:JSON.stringify({decision:'publish'})});
    assert.equal(response.status,200);
    const result=await response.json();
    assert.equal(result.notified,1,'only the buyer with enabled price alerts is notified');
    const notice=db.prepare('SELECT type,old_price,new_price,message FROM notifications WHERE user_id=? AND listing_id=?').get(buyerId,listingId);
    assert.equal(notice.type,'target_price_reached');
    assert.equal(notice.old_price,120000);
    assert.equal(notice.new_price,100000);
    assert.match(notice.message,/מחיר היעד האישי שלך/);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND listing_id=?').get(mutedId,listingId).n,0,'muted price alerts remain silent');
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND listing_id=?').get(otherId,listingId).n,0,'accounts without a favorite do not receive price alerts');
  }finally{
    db.prepare('DELETE FROM listings WHERE id=?').run(listingId);
    db.prepare('DELETE FROM users WHERE id IN (?,?,?,?)').run(sellerId,buyerId,mutedId,otherId);
  }
});
