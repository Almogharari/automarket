import http from 'node:http';
import { readFile, writeFile, mkdir, unlink } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID, randomBytes, createHash, createHmac, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt=promisify(scryptCb), root=resolve('public'), uploadRoot=resolve(process.env.AUTOMARKET_UPLOAD_DIR||'./data/uploads');
const db=new DatabaseSync(process.env.AUTOMARKET_DB||'./data/automarket.sqlite');
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL,email TEXT NOT NULL UNIQUE,phone TEXT NOT NULL,password_hash TEXT NOT NULL,created_at TEXT NOT NULL,preferred_city TEXT NOT NULL DEFAULT '',seller_type TEXT NOT NULL DEFAULT 'private',business_plan TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires_at TEXT NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS listings(id TEXT PRIMARY KEY,make TEXT NOT NULL,model TEXT NOT NULL,year INTEGER NOT NULL,price INTEGER NOT NULL,mileage INTEGER NOT NULL,owners INTEGER NOT NULL,city TEXT NOT NULL,description TEXT NOT NULL,phone TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending_review',created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS inquiries(id TEXT PRIMARY KEY,listing_id TEXT NOT NULL REFERENCES listings(id),name TEXT NOT NULL,phone TEXT NOT NULL,message TEXT NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS inquiry_activity(id TEXT PRIMARY KEY,inquiry_id TEXT NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,seller_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,action TEXT NOT NULL,old_value TEXT NOT NULL DEFAULT '',new_value TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS favorites(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,created_at TEXT NOT NULL,note TEXT NOT NULL DEFAULT '',buyer_status TEXT NOT NULL DEFAULT 'saved',updated_at TEXT,PRIMARY KEY(user_id,listing_id));
CREATE TABLE IF NOT EXISTS listing_images(id TEXT PRIMARY KEY,listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,mime TEXT NOT NULL,ext TEXT NOT NULL,size INTEGER NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS listing_reports(id TEXT PRIMARY KEY,listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,reason TEXT NOT NULL,message TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'open',created_at TEXT NOT NULL,UNIQUE(listing_id,user_id));
CREATE TABLE IF NOT EXISTS saved_searches(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,name TEXT NOT NULL,filters_json TEXT NOT NULL,alert_enabled INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_listings_public ON listings(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_comps ON listings(status,make,model,year,price);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);
CREATE TABLE IF NOT EXISTS listing_price_history(id TEXT PRIMARY KEY,listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,old_price INTEGER,new_price INTEGER NOT NULL,recorded_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS listing_disclosures(listing_id TEXT PRIMARY KEY REFERENCES listings(id) ON DELETE CASCADE,accident_history TEXT NOT NULL DEFAULT 'unknown',service_history TEXT NOT NULL DEFAULT 'unknown',test_until TEXT NOT NULL DEFAULT '',known_faults TEXT NOT NULL DEFAULT '',declared_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS listing_review_history(id TEXT PRIMARY KEY,listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,actor TEXT NOT NULL,decision TEXT NOT NULL,reason TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS listing_activity(id TEXT PRIMARY KEY,listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,action TEXT NOT NULL,old_value TEXT NOT NULL DEFAULT '',new_value TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS listing_views(id TEXT PRIMARY KEY,listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,viewer_hash TEXT NOT NULL,view_date TEXT NOT NULL,created_at TEXT NOT NULL,UNIQUE(listing_id,viewer_hash,view_date));
CREATE TABLE IF NOT EXISTS app_secrets(name TEXT PRIMARY KEY,value TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_listing_views_listing_date ON listing_views(listing_id,view_date);
CREATE INDEX IF NOT EXISTS idx_listing_review_history ON listing_review_history(listing_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_listing_activity_owner ON listing_activity(owner_id,listing_id,created_at DESC);
CREATE TABLE IF NOT EXISTS notifications(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,listing_id TEXT REFERENCES listings(id) ON DELETE CASCADE,type TEXT NOT NULL,title TEXT NOT NULL,message TEXT NOT NULL,old_price INTEGER,new_price INTEGER,read_at TEXT,created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id,created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_new_listing_notification_unique ON notifications(user_id,listing_id,type) WHERE type='new_listing';
CREATE TABLE IF NOT EXISTS notification_preferences(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,new_listings INTEGER NOT NULL DEFAULT 1,price_drops INTEGER NOT NULL DEFAULT 1,listing_updates INTEGER NOT NULL DEFAULT 1,inquiries INTEGER NOT NULL DEFAULT 1,updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS seller_plan_requests(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,requested_plan TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL,reviewed_at TEXT,admin_note TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS seller_profiles(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,business_name TEXT NOT NULL DEFAULT '',about TEXT NOT NULL DEFAULT '',city TEXT NOT NULL DEFAULT '',website TEXT NOT NULL DEFAULT '',public_phone INTEGER NOT NULL DEFAULT 0,updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS seller_team_members(owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,role TEXT NOT NULL CHECK(role IN ('admin','sales')),created_at TEXT NOT NULL,PRIMARY KEY(owner_id,user_id));
CREATE TABLE IF NOT EXISTS seller_team_invites(id TEXT PRIMARY KEY,owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,email TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('admin','sales')),token_hash TEXT NOT NULL UNIQUE,expires_at TEXT NOT NULL,created_at TEXT NOT NULL,accepted_at TEXT,revoked_at TEXT);
CREATE TABLE IF NOT EXISTS inquiry_assignments(inquiry_id TEXT PRIMARY KEY REFERENCES inquiries(id) ON DELETE CASCADE,owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,assignee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,assigned_by TEXT NOT NULL REFERENCES users(id),assigned_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS seller_listing_tasks(id TEXT PRIMARY KEY,owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,created_by TEXT NOT NULL REFERENCES users(id),assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,title TEXT NOT NULL,description TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','done')),due_date TEXT,created_at TEXT NOT NULL,completed_at TEXT);
CREATE INDEX IF NOT EXISTS idx_seller_listing_tasks_owner ON seller_listing_tasks(owner_id,status,due_date);
CREATE INDEX IF NOT EXISTS idx_team_invites_owner ON seller_team_invites(owner_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inquiry_assignments_assignee ON inquiry_assignments(assignee_id,owner_id);`);
// Remove expired sessions during startup; expired tokens must not accumulate indefinitely.
db.prepare('DELETE FROM sessions WHERE expires_at<=?').run(new Date().toISOString());

// The product supports one business membership per login. Keep the oldest legacy membership before enforcing that invariant.
db.exec("DELETE FROM seller_team_members WHERE rowid IN (SELECT rowid FROM (SELECT rowid,ROW_NUMBER() OVER(PARTITION BY user_id ORDER BY created_at ASC,owner_id ASC) AS membership_rank FROM seller_team_members) WHERE membership_rank>1); CREATE UNIQUE INDEX IF NOT EXISTS idx_seller_team_members_user_unique ON seller_team_members(user_id);");
const imageCols=db.prepare('PRAGMA table_info(listing_images)').all().map(x=>x.name);if(!imageCols.includes('content_hash'))db.exec("ALTER TABLE listing_images ADD COLUMN content_hash TEXT NOT NULL DEFAULT ''");if(!imageCols.includes('sort_order')){db.exec('ALTER TABLE listing_images ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0');db.exec("UPDATE listing_images AS target SET sort_order=(SELECT COUNT(*)-1 FROM listing_images AS prior WHERE prior.listing_id=target.listing_id AND (prior.created_at<target.created_at OR (prior.created_at=target.created_at AND prior.id<=target.id)))");}db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_listing_images_content_hash ON listing_images(listing_id,content_hash) WHERE content_hash!=''");
const favoriteCols=db.prepare('PRAGMA table_info(favorites)').all().map(x=>x.name);if(!favoriteCols.includes('note'))db.exec("ALTER TABLE favorites ADD COLUMN note TEXT NOT NULL DEFAULT ''");if(!favoriteCols.includes('buyer_status'))db.exec("ALTER TABLE favorites ADD COLUMN buyer_status TEXT NOT NULL DEFAULT 'saved'");if(!favoriteCols.includes('updated_at'))db.exec('ALTER TABLE favorites ADD COLUMN updated_at TEXT');if(!favoriteCols.includes('next_action_at'))db.exec('ALTER TABLE favorites ADD COLUMN next_action_at TEXT');if(!favoriteCols.includes('target_price'))db.exec('ALTER TABLE favorites ADD COLUMN target_price INTEGER');
const savedSearchCols=db.prepare('PRAGMA table_info(saved_searches)').all().map(x=>x.name);if(!savedSearchCols.includes('alert_enabled'))db.exec('ALTER TABLE saved_searches ADD COLUMN alert_enabled INTEGER NOT NULL DEFAULT 1');
db.prepare("INSERT OR IGNORE INTO app_secrets(name,value) VALUES('analytics_hash_secret',?)").run(randomBytes(32).toString('hex'));
const analyticsHashSecret=db.prepare("SELECT value FROM app_secrets WHERE name='analytics_hash_secret'").get().value;
function notificationEnabled(userId,type){if(!userId)return false;const row=db.prepare('SELECT * FROM notification_preferences WHERE user_id=?').get(userId);if(!row)return true;const key=type==='new_listing'?'new_listings':['price_drop','target_price_reached'].includes(type)?'price_drops':type==='inquiry'?'inquiries':'listing_updates';return row[key]===1;}
function notifyFavoritePriceChange(listing,oldPrice,newPrice,now){if(!(newPrice<oldPrice))return 0;let count=0;const buyers=db.prepare('SELECT user_id,target_price FROM favorites WHERE listing_id=? AND user_id!=?').all(listing.id,listing.seller_id||'');const add=db.prepare('INSERT INTO notifications(id,user_id,listing_id,type,title,message,old_price,new_price,created_at) VALUES(?,?,?,?,?,?,?,?,?)');for(const buyer of buyers){if(!notificationEnabled(buyer.user_id,'price_drop'))continue;const reached=buyer.target_price!==null&&oldPrice>buyer.target_price&&newPrice<=buyer.target_price;add.run(randomUUID(),buyer.user_id,listing.id,reached?'target_price_reached':'price_drop',reached?'מחיר היעד שהגדרת הושג': 'ירידת מחיר ברכב ששמרת',reached?`${listing.make} ${listing.model} ${listing.year}: המחיר ירד ל־₪${newPrice.toLocaleString('he-IL')} — מחיר היעד האישי שלך (${buyer.target_price.toLocaleString('he-IL')} ₪) הושג.`:`${listing.make} ${listing.model} ${listing.year}: המחיר ירד מ־₪${oldPrice.toLocaleString('he-IL')} ל־₪${newPrice.toLocaleString('he-IL')}.`,oldPrice,newPrice,now);count++;}return count;}
if(!db.prepare('PRAGMA table_info(users)').all().some(x=>x.name==='preferred_city')) db.exec("ALTER TABLE users ADD COLUMN preferred_city TEXT NOT NULL DEFAULT ''");
const userCols=db.prepare('PRAGMA table_info(users)').all().map(x=>x.name);if(!userCols.includes('seller_type'))db.exec("ALTER TABLE users ADD COLUMN seller_type TEXT NOT NULL DEFAULT 'private'");if(!userCols.includes('business_plan'))db.exec("ALTER TABLE users ADD COLUMN business_plan TEXT NOT NULL DEFAULT ''");
const cols=db.prepare('PRAGMA table_info(listings)').all().map(x=>x.name); if(!cols.includes('seller_id')) db.exec('ALTER TABLE listings ADD COLUMN seller_id TEXT REFERENCES users(id)');
if(!db.prepare('PRAGMA table_info(inquiries)').all().some(x=>x.name==='seller_id')) db.exec('ALTER TABLE inquiries ADD COLUMN seller_id TEXT REFERENCES users(id)');
const inquiryCols=db.prepare('PRAGMA table_info(inquiries)').all().map(x=>x.name);if(!inquiryCols.includes('buyer_id'))db.exec('ALTER TABLE inquiries ADD COLUMN buyer_id TEXT REFERENCES users(id)');if(!inquiryCols.includes('seller_status'))db.exec("ALTER TABLE inquiries ADD COLUMN seller_status TEXT NOT NULL DEFAULT 'new'");if(!inquiryCols.includes('seller_note'))db.exec("ALTER TABLE inquiries ADD COLUMN seller_note TEXT NOT NULL DEFAULT ''");if(!inquiryCols.includes('seller_updated_at'))db.exec('ALTER TABLE inquiries ADD COLUMN seller_updated_at TEXT');if(!inquiryCols.includes('seller_priority'))db.exec("ALTER TABLE inquiries ADD COLUMN seller_priority TEXT NOT NULL DEFAULT 'normal'");if(!inquiryCols.includes('follow_up_at'))db.exec('ALTER TABLE inquiries ADD COLUMN follow_up_at TEXT');if(!inquiryCols.includes('buyer_update'))db.exec("ALTER TABLE inquiries ADD COLUMN buyer_update TEXT NOT NULL DEFAULT ''");
if(!db.prepare('PRAGMA table_info(inquiry_activity)').all().some(x=>x.name==='actor_id'))db.exec('ALTER TABLE inquiry_activity ADD COLUMN actor_id TEXT REFERENCES users(id)');
db.exec("CREATE INDEX IF NOT EXISTS idx_inquiry_activity_seller ON inquiry_activity(seller_id,inquiry_id,created_at DESC); CREATE INDEX IF NOT EXISTS idx_inquiries_listing_status ON inquiries(listing_id,seller_status,created_at DESC)");db.exec("CREATE INDEX IF NOT EXISTS idx_inquiries_buyer_created ON inquiries(buyer_id,created_at DESC)");db.exec("CREATE INDEX IF NOT EXISTS idx_inquiries_followup ON inquiries(seller_id,follow_up_at,seller_status)");
if(!cols.includes('updated_at')) db.exec('ALTER TABLE listings ADD COLUMN updated_at TEXT');
if(!cols.includes('deleted_at')) db.exec('ALTER TABLE listings ADD COLUMN deleted_at TEXT');
const listingCols=db.prepare('PRAGMA table_info(listings)').all().map(x=>x.name); if(!listingCols.includes('quality_json')) db.exec('ALTER TABLE listings ADD COLUMN quality_json TEXT'); if(!listingCols.includes('completeness_score')) db.exec('ALTER TABLE listings ADD COLUMN completeness_score INTEGER'); if(!listingCols.includes('review_signals_json')) db.exec('ALTER TABLE listings ADD COLUMN review_signals_json TEXT');
if(!listingCols.includes('correction_reason')) db.exec("ALTER TABLE listings ADD COLUMN correction_reason TEXT NOT NULL DEFAULT ''");
for(const [name,definition] of [['body_type',"TEXT NOT NULL DEFAULT ''"],['fuel_type',"TEXT NOT NULL DEFAULT ''"],['transmission',"TEXT NOT NULL DEFAULT ''"]])if(!db.prepare('PRAGMA table_info(listings)').all().some(x=>x.name===name))db.exec(`ALTER TABLE listings ADD COLUMN ${name} ${definition}`);
db.exec('CREATE INDEX IF NOT EXISTS idx_listings_vehicle_filters ON listings(status,body_type,fuel_type,transmission,year,price)');
db.exec('CREATE INDEX IF NOT EXISTS idx_saved_searches_user_updated ON saved_searches(user_id,updated_at DESC)');
db.exec('CREATE INDEX IF NOT EXISTS idx_saved_searches_alerts ON saved_searches(alert_enabled,user_id)');
db.exec('CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id,created_at DESC) WHERE read_at IS NULL');
db.exec('CREATE INDEX IF NOT EXISTS idx_notifications_feed ON notifications(user_id,created_at DESC,id DESC)');
const token=process.env.ADMIN_TOKEN||'', inspectionCache=new Map(), json=(res,code,data)=>{res.writeHead(code,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(data));};
function safeExternalHttpUrl(value){try{const url=new URL(String(value||''));return ['https:','http:'].includes(url.protocol)?url.href:null;}catch{return null;}}
function safeContactPhone(value){const phone=String(value||'').trim();return /^[+0-9() .-]{6,30}$/.test(phone)?phone:null;}
function cacheInspection(key,data){const now=Date.now();for(const [k,v] of inspectionCache)if(v.expires<=now)inspectionCache.delete(k);if(inspectionCache.size>=80&&!inspectionCache.has(key))inspectionCache.delete(inspectionCache.keys().next().value);inspectionCache.delete(key);inspectionCache.set(key,{data,expires:now+6*60*60*1000});}
async function body(req){let s='';for await(const c of req){s+=c;if(s.length>20000)throw Error('body_too_large');}return JSON.parse(s||'{}');}
async function rawBody(req,max=5*1024*1024){const chunks=[];let size=0;for await(const c of req){size+=c.length;if(size>max)throw Error('body_too_large');chunks.push(c);}return Buffer.concat(chunks);}
function imageType(b){if(b.length>=3&&b[0]===0xff&&b[1]===0xd8&&b[2]===0xff)return {mime:'image/jpeg',ext:'.jpg'};if(b.length>=8&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return {mime:'image/png',ext:'.png'};if(b.length>=12&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')return {mime:'image/webp',ext:'.webp'};return null;}
function imagesFor(id){return db.prepare("SELECT id, '/media/'||id AS url FROM listing_images WHERE listing_id=? ORDER BY sort_order ASC,created_at ASC,id ASC").all(id);}
function valuationFor(listing){
 // Compare only public asking prices from this marketplace; never label these as completed-sale prices.
 const rows=db.prepare(`SELECT id,price,year,mileage FROM listings WHERE status='published' AND make=? AND model=? AND year BETWEEN ? AND ? AND id!=? ORDER BY year DESC`).all(listing.make,listing.model,Math.max(1980,listing.year-2),Math.min(new Date().getFullYear()+1,listing.year+2),listing.id);
 const mileageBand=Math.max(20000,Math.round(listing.mileage*0.4));
 const close=rows.filter(x=>Math.abs(x.mileage-listing.mileage)<=mileageBand).map(x=>x.price).sort((a,b)=>a-b);
 const prices=close.length>=3?close:rows.map(x=>x.price).sort((a,b)=>a-b);
 const median=a=>{if(!a.length)return null;const m=Math.floor(a.length/2);return a.length%2?a[m]:Math.round((a[m-1]+a[m])/2);};
 const quantile=(a,q)=>{if(!a.length)return null;const pos=(a.length-1)*q,lo=Math.floor(pos),hi=Math.ceil(pos);return Math.round(a[lo]+(a[hi]-a[lo])*(pos-lo));};
 const n=prices.length,mid=median(prices),enough=n>=3;
 return {status:enough?'indicative':'insufficient_data',asking_price:listing.price,estimated_median:enough?mid:null,range:enough?{low:quantile(prices,.25),high:quantile(prices,.75)}:null,comparison_count:n,year_window:{from:Math.max(1980,listing.year-2),to:Math.min(new Date().getFullYear()+1,listing.year+2)},mileage_matched:close.length>=3,price_difference_percent:enough?Math.round((listing.price-mid)/mid*1000)/10:null,source:'מודעות פעילות שפורסמו ואושרו ב־AutoMarket',methodology:'חציון וטווח רבעונים של מחירי בקשה במודעות דומות מאותו יצרן ודגם, עד שנתיים הפרש. כשיש לפחות 3 התאמות קילומטראז׳, החישוב משתמש בהן.',disclaimer:'זהו מדד השוואתי למחירי בקשה במודעות פעילות בלבד — לא מחיר עסקה, לא מחירון רשמי ולא הערכת שמאי. המודעות עשויות להיות שונות במצב, ברמת גימור, בתאונות ובהיסטוריית הטיפולים.'};
}

const hash=t=>createHash('sha256').update(t).digest('hex');
function cookie(req){const raw=req.headers.cookie||'';const m=raw.match(/(?:^|;\s*)am_session=([A-Za-z0-9_-]+)/);return m?.[1]||'';}
function userFor(req){const t=cookie(req);if(!t)return null;const tokenHash=hash(t),now=new Date().toISOString();const session=db.prepare('SELECT expires_at FROM sessions WHERE token_hash=?').get(tokenHash);if(!session)return null;if(session.expires_at<=now){db.prepare('DELETE FROM sessions WHERE token_hash=?').run(tokenHash);return null;}const row=db.prepare('SELECT id,name,email,phone,preferred_city FROM users WHERE id=(SELECT user_id FROM sessions WHERE token_hash=?)').get(tokenHash);return row||null;}
function setCookie(res,t){res.setHeader('Set-Cookie',`am_session=${t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800${process.env.NODE_ENV==='production'?'; Secure':''}`);}
function clearCookie(res){res.setHeader('Set-Cookie','am_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');}
function isAdmin(req){const got=Buffer.from(req.headers['x-admin-token']||''),expected=Buffer.from(token);return !!token&&got.length===expected.length&&timingSafeEqual(got,expected);}
const SELLER_PLANS={private:{type:'private',plan:'private',label:'מוכר פרטי',limit:5,seats:1},basic:{type:'business',plan:'basic',label:'עסק בסיסית',limit:15,seats:2},advanced:{type:'business',plan:'advanced',label:'עסק מתקדמת',limit:30,seats:5},premium:{type:'business',plan:'premium',label:'עסק פרימיום',limit:50,seats:10}};
function sellerPlanFor(userId){const u=db.prepare('SELECT seller_type,business_plan FROM users WHERE id=?').get(userId);const key=u?.seller_type==='business'?u.business_plan:'private';return SELLER_PLANS[key]||SELLER_PLANS.private;}
function sellerSeatUsage(ownerId){const plan=sellerPlanFor(ownerId),now=new Date().toISOString(),members=db.prepare('SELECT COUNT(*) AS n FROM seller_team_members WHERE owner_id=?').get(ownerId).n,pending=db.prepare("SELECT COUNT(*) AS n FROM seller_team_invites WHERE owner_id=? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>?").get(ownerId,now).n;const used=1+members+pending;return {limit:plan.seats,used,member_count:1+members,pending_invites:pending,remaining:Math.max(0,plan.seats-used),can_invite:used<plan.seats};}
function sellerUsage(userId){const plan=sellerPlanFor(userId),used=db.prepare("SELECT COUNT(*) AS n FROM listings WHERE seller_id=? AND status NOT IN ('deleted','rejected','paused','sold')").get(userId).n;const seats=sellerSeatUsage(userId);return {seller_type:plan.type,plan:plan.plan,label:plan.label,limit:plan.limit,used,remaining:Math.max(0,plan.limit-used),can_publish:used<plan.limit,seat_limit:seats.limit,seat_used:seats.member_count,seat_pending:seats.pending_invites,seat_remaining:seats.remaining,can_invite:plan.type==='business'&&seats.can_invite,packages:{private:5,basic:15,advanced:30,premium:50},seat_packages:{private:1,basic:2,advanced:5,premium:10},billing_status:'not_connected'};}
function teamMembership(ownerId,userId){if(ownerId===userId)return {owner_id:ownerId,user_id:userId,role:'owner'};return db.prepare('SELECT owner_id,user_id,role FROM seller_team_members WHERE owner_id=? AND user_id=?').get(ownerId,userId)||null;}
function teamOwnerForUser(userId){return db.prepare('SELECT owner_id,role FROM seller_team_members WHERE user_id=? ORDER BY created_at LIMIT 1').get(userId)||null;}
function inquiryPermission(inquiryId,userId){const row=db.prepare('SELECT i.id,l.seller_id AS owner_id FROM inquiries i JOIN listings l ON l.id=i.listing_id WHERE i.id=?').get(inquiryId);if(!row?.owner_id)return null;const member=teamMembership(row.owner_id,userId);if(!member)return null;if(member.role==='sales'&&!db.prepare('SELECT 1 FROM inquiry_assignments WHERE inquiry_id=? AND owner_id=? AND assignee_id=?').get(inquiryId,row.owner_id,userId))return null;return {...row,role:member.role};}
function validIsraeliContactPhone(value){const digits=String(value||'').replace(/\D/g,'');return /^(?:0[2-9]\d{7,8}|972[2-9]\d{7,8})$/.test(digits);}
function validListingText(value,min,max,{multiline=false}={}){
 if(typeof value!=='string')return false;
 const text=value.trim();
 if(text.length<min||text.length>max)return false;
 const controls=multiline?/[^\P{Cc}\n\r\t]/u:/\p{Cc}/u;
 return !controls.test(text);
}
function validListingInteger(value,min,max){
 const text=String(value??'');
 if(!/^\d{1,8}$/.test(text))return false;
 const number=Number(text);
 return Number.isSafeInteger(number)&&number>=min&&number<=max;
}
function validListing(x){
 return !!x&&validListingText(x.make,2,60)&&validListingText(x.model,1,80)&&
  validListingInteger(x.year,1980,new Date().getFullYear()+1)&&
  validListingInteger(x.price,1000,10000000)&&validListingInteger(x.mileage,0,1000000)&&
  validListingInteger(x.owners,0,15)&&validListingText(x.city,2,80)&&
  validListingText(x.description,10,2000,{multiline:true})&&
  typeof x.phone==='string'&&x.phone.length<=20&&!/\p{Cc}/u.test(x.phone)&&validIsraeliContactPhone(x.phone);
}
function vehicleAttribute(value,allowed){const v=String(value||'').trim();return allowed.includes(v)?v:'';}
const vehicleAttributeOptions={body_type:['SUV','sedan','hatchback','station','coupe','minivan','pickup'],fuel_type:['בנזין','דיזל','היברידי','פלאג-אין היברידי','חשמלי','גז'],transmission:['automatic','manual','robotic','cvt']};

function normalizeDisclosure(x={}){
 const accident=['unknown','none','reported'].includes(x.accident_history)?x.accident_history:'unknown';
 const service=['unknown','partial','documented'].includes(x.service_history)?x.service_history:'unknown';
 const test=String(x.test_until||'').trim();
 const validDate=!test||(/^\d{4}-\d{2}-\d{2}$/.test(test)&&!Number.isNaN(Date.parse(test+'T00:00:00Z'))&&new Date(test+'T00:00:00Z').toISOString().slice(0,10)===test);
 if(!validDate)throw Error('invalid_disclosure_date');
 const faults=String(x.known_faults||'').trim().slice(0,1200);
 return {accident_history:accident,service_history:service,test_until:test,known_faults:faults};
}
function saveDisclosure(listingId,x){const d=normalizeDisclosure(x);db.prepare(`INSERT INTO listing_disclosures(listing_id,accident_history,service_history,test_until,known_faults,declared_at) VALUES(?,?,?,?,?,?) ON CONFLICT(listing_id) DO UPDATE SET accident_history=excluded.accident_history,service_history=excluded.service_history,test_until=excluded.test_until,known_faults=excluded.known_faults,declared_at=excluded.declared_at`).run(listingId,d.accident_history,d.service_history,d.test_until,d.known_faults,new Date().toISOString());return d;}

function normalizedVehicleText(value){return String(value||'').normalize('NFKC').toLocaleLowerCase('he-IL').replace(/[\s\-_'"׳״.,/\\]/g,'').trim();}
function potentialDuplicatesFor(x,excludeId=null){
 const make=normalizedVehicleText(x.make),model=normalizedVehicleText(x.model),year=Number(x.year),mileage=Number(x.mileage),price=Number(x.price);
 if(!make||!model||!Number.isFinite(year)||!Number.isFinite(mileage)||!Number.isFinite(price))return {count:0,signals:[]};
 const candidates=db.prepare(`SELECT id,make,model,year,price,mileage,status,created_at FROM listings WHERE status IN ('published','pending_review') AND id!=? AND year BETWEEN ? AND ? ORDER BY created_at DESC LIMIT 500`).all(excludeId||'',year-1,year+1);
 const matches=candidates.filter(row=>normalizedVehicleText(row.make)===make&&normalizedVehicleText(row.model)===model&&Math.abs(Number(row.mileage)-mileage)<=Math.max(5000,Math.round(mileage*.05))&&Math.abs(Number(row.price)-price)<=Math.max(10000,Math.round(price*.25)));
 return {count:matches.length,signals:matches.slice(0,5).map(row=>({listing_id:row.id,status:row.status,year:row.year,mileage:row.mileage,price:row.price,created_at:row.created_at}))};
}
function checkListingConsistency(x={}){
 const signals=[];const add=(code,field,severity,message,details={})=>signals.push({code,field,severity,message,...details});
 const desc=String(x.description||'').normalize('NFKC').toLocaleLowerCase('he-IL');
 const faults=String(x.known_faults||'').trim();
 const accident=String(x.accident_history||'unknown');
 const positiveAccident=/(עבר\s+תאונה|הייתה\s+תאונה|היו\s+תאונות|תאונות\s+בעבר|פגיעת\s+שלדה|ירידת\s+ערך)/i.test(desc);
 const negativeAccident=/(ללא\s+תאונות|לא\s+עבר\s+תאונה|מעולם\s+לא\s+עבר\s+תאונה)/i.test(desc);
 if(accident==='none'&&positiveAccident)add('accident_declaration_conflict','accident_history','review','הצהרת המוכר: לא היו תאונות, אך בתיאור מופיע אזכור אפשרי לתאונה, פגיעת שלדה או ירידת ערך. יש לברר מול המוכר.');
 if(accident==='reported'&&negativeAccident)add('accident_description_conflict','accident_history','review','הצהרת המוכר מציינת שהיו תאונות, אך בתיאור נכתב שלא היו. יש לברר איזו גרסה נכונה.');
 if(accident==='none'&&/(תאונה|תאונות|שלדה|ירידת\s+ערך)/i.test(faults))add('accident_faults_conflict','known_faults','review','הצהרת המוכר לגבי תאונות אינה מתיישבת בבירור עם פירוט הפגמים. נדרשת הבהרה.');
 const service=String(x.service_history||'unknown');
 if(service==='documented'&&/(אין\s+(ספר|תיעוד)\s+טיפולים|ללא\s+(ספר|תיעוד)\s+טיפולים|לא\s+קיים\s+תיעוד\s+טיפולים)/i.test(desc))add('service_records_conflict','service_history','review','סומן שקיים תיעוד טיפולים, אך בתיאור נכתב שאין תיעוד. יש לברר לפני פרסום.');
 const test=String(x.test_until||'').trim();const testDate=/^\d{4}-\d{2}-\d{2}$/.test(test)?new Date(test+'T00:00:00Z'):null;const validTest=testDate&&!Number.isNaN(testDate.valueOf())&&testDate.toISOString().slice(0,10)===test;const now=new Date();const today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
 if(validTest&&test<today&&/(טסט\s+בתוקף|טסט\s+לשנה|טסט\s+עד\s+שנה)/i.test(desc))add('inspection_expired_conflict','test_until','review','תאריך הטסט שהוזן כבר חלף, אך בתיאור נכתב שהטסט בתוקף. יש לאמת את התאריך.');
 if(validTest&&test>=today&&/(אין\s+טסט|ללא\s+טסט|טסט\s+פג|טסט\s+לא\s+בתוקף)/i.test(desc))add('inspection_description_conflict','test_until','review','תאריך הטסט שהוזן עתידי, אך בתיאור נכתב שאין טסט או שהוא פג. יש לברר.');
 const ownerMatch=desc.match(/(?:יד|בעלים)\s*(ראשונה|שנייה|שלישית|רביעית|חמישית|[1-9])/i);if(ownerMatch){const words={'ראשונה':1,'שנייה':2,'שלישית':3,'רביעית':4,'חמישית':5};const hand=words[ownerMatch[1]]||Number(ownerMatch[1]);if(Number.isFinite(hand)&&hand>0&&hand!==Number(x.owners)+1)add('owners_count_conflict','owners','review',`בתיאור מופיעה ${hand} יד, אך לפי שדה הבעלים הקודמים מדובר ביד ${Number(x.owners)+1}. יש לברר את המספר הנכון.`);}
 const mileageMatches=[...desc.matchAll(/(\d{1,3}(?:[,\s.]\d{3})+|\d{4,6})\s*(?:קמ|ק״מ|ק"מ)/g)].map(m=>Number(m[1].replace(/[,.\s]/g,''))).filter(Number.isFinite);if(mileageMatches.some(v=>Math.abs(v-Number(x.mileage))>1000))add('mileage_description_conflict','mileage','review','הקילומטראז׳ שמופיע בתיאור שונה ביותר מ־1,000 ק״מ מהשדה המספרי. יש לוודא מהו הנתון הנכון.');
 return {status:signals.length?'review_needed':'no_obvious_conflict',count:signals.length,signals,disclaimer:'בדיקת טקסט וכללים פשוטה לאיתור סתירות אפשריות. היא עלולה לפספס ניסוחים או לסמן אזכור בהקשר אחר; כל ממצא דורש בירור אנושי ואינו קביעה שהמוכר הטעה.'};
}

function assessListing(x,excludeId=null){
 const warnings=[];const add=(code,severity,message)=>warnings.push({code,severity,message});
 const consistency=checkListingConsistency(x);for(const signal of consistency.signals)add(signal.code,signal.severity,signal.message);
 const year=Number(x.year),price=Number(x.price),mileage=Number(x.mileage),owners=Number(x.owners),age=Math.max(0,new Date().getFullYear()-year);
 if(price<10000)add('price_unusually_low','review','המחיר נמוך במיוחד — כדאי לוודא שלא חסרה ספרה');
 if(price>1500000)add('price_unusually_high','review','המחיר גבוה במיוחד — כדאי לוודא שהוזן נכון');
 if(mileage>350000)add('mileage_high','review','הקילומטראז׳ גבוה במיוחד — מומלץ לוודא מול מד האוץ');
 if(age>0&&mileage<age*1500)add('mileage_unusually_low','review','הקילומטראז׳ נמוך ביחס לגיל הרכב — ייתכן שזה תקין, אך כדאי לאמת');
 if(owners>=8)add('many_previous_owners','review','מספר הבעלים הקודמים גבוה — מומלץ לוודא את הנתון');
 const duplicateCheck=potentialDuplicatesFor(x,excludeId);if(duplicateCheck.count)add('possible_duplicate','review',`נמצאו ${duplicateCheck.count} מודעות דומות מאוד לפי דגם, שנתון, קילומטראז׳ ומחיר. ייתכן שמדובר ברכב שכבר פורסם — בדקו לפני שליחה.`);
 if(year>=new Date().getFullYear()&&mileage>30000)add('year_mileage_conflict','review','השילוב בין שנתון לקילומטראז׳ חריג ודורש בדיקה');
 const desc=String(x.description||'');if(desc.length<35)add('short_description','info','התיאור קצר. הוסיפו מידע על טיפולים, טסט, תאונות ופגמים ידועים');
 if(!/(טיפולים|טיפול|ספר רכב|מוסך)/i.test(desc)&&String(x.service_history||'unknown')==='unknown')add('service_history_missing','info','לא נמסר מידע על היסטוריית טיפולים — אפשר לציין אם קיים תיעוד או שאין מידע');
 const testUntil=String(x.test_until||'').trim();
 if(!testUntil)add('test_expiry_not_provided','info','לא הוזן תאריך תוקף טסט. מומלץ להשלים כדי שהקונה יוכל להבין את מצב הרישוי');
 else if(/^\d{4}-\d{2}-\d{2}$/.test(testUntil)&&!Number.isNaN(Date.parse(testUntil+'T00:00:00Z'))){const expiry=new Date(testUntil+'T00:00:00Z');const today=new Date();today.setUTCHours(0,0,0,0);const days=Math.ceil((expiry-today)/86400000);if(days<0)add('test_expired','info',`תאריך הטסט שהוזן חלף לפני ${Math.abs(days)} ימים. יש לוודא שהרכב מוצג בהתאם למצב הרישוי הנוכחי.`);else if(days<=30)add('test_expiring_soon','info',`תוקף הטסט מסתיים בעוד ${days} ימים. מומלץ לוודא שהתאריך עדכני.`);}
 if(String(x.accident_history||'unknown')==='unknown')add('accident_history_not_provided','info','לא נמסרה הצהרה לגבי היסטוריית תאונות');
 if(!String(x.known_faults||'').trim())add('known_faults_not_provided','info','לא נמסר פירוט לגבי תקלות או פגמים ידועים. אין להסיק מכך שאין פגמים');
 const description=String(x.description||'');let completenessScore=70;if(description.length>=40)completenessScore+=10;if(/(טיפולים|טיפול|ספר רכב|מוסך)/i.test(description)||['documented','partial'].includes(String(x.service_history||'')))completenessScore+=7;if(testUntil)completenessScore+=7;if(/(תאונה|צבע|פחחות|פגם|תקלה)/i.test(description)||String(x.known_faults||'').trim())completenessScore+=6;
 return {completenessScore,warnings,potentialDuplicateCount:duplicateCheck.count,consistency,disclaimer:'בדיקה אוטומטית ראשונית בלבד. התאמה למודעה אחרת אינה מוכיחה שמדובר בכפילות; ייתכן שמדובר ברכבים שונים. חריגה אינה מוכיחה שהמידע שגוי ואינה אימות של הרכב או של מחיר השוק.'};
}

const attempts=new Map();let limitCalls=0;function limited(key,max=8){const now=Date.now(),windowMs=15*60e3;let a=(attempts.get(key)||[]).filter(t=>now-t<windowMs);a.push(now);attempts.delete(key);attempts.set(key,a);if((++limitCalls%100)===0){for(const [k,times] of attempts)if(!times.some(t=>now-t<windowMs))attempts.delete(k);}while(attempts.size>2000)attempts.delete(attempts.keys().next().value);return a.length>max;}
function sameOrigin(req){const o=req.headers.origin;if(!o)return true;try{return new URL(o).host===req.headers.host;}catch{return false;}}

const VEHICLE_RESOURCES={
 active:{id:process.env.VEHICLE_REGISTRY_RESOURCE||'053cea08-09bc-40ec-8f7a-156f0677aff3',label:'רישום רכב פעיל',url:'https://data.gov.il/dataset/private-and-commercial-vehicles',filter:'mispar_rechev'},
 mileage:{id:process.env.VEHICLE_MILEAGE_RESOURCE||'56063a99-8a3e-4ff4-912e-5966c0279bad',label:'היסטוריית קילומטראז׳ ומבחנים',url:'https://data.gov.il/dataset/shinui_mivne',filter:'mispar_rechev'},
 ownership:{id:process.env.VEHICLE_OWNERSHIP_RESOURCE||'bb2355dc-9ec7-4f06-9c3f-3344672171da',label:'היסטוריית סוגי בעלות',url:'https://data.gov.il/dataset/shinui_mivne',filter:'mispar_rechev'},
 recalls:{id:process.env.VEHICLE_RECALL_RESOURCE||'36bf1404-0be4-49d2-82dc-2f1ead4a8b93',label:'קריאות שירות / ריקולים פתוחים',url:'https://data.gov.il/dataset/hagbalat_recall',filter:'MISPAR_RECHEV'}
};
async function queryVehicleResource(config,plate){
 const params=new URLSearchParams({resource_id:config.id,limit:'100',filters:JSON.stringify({[config.filter]:Number(plate)})});
 const response=await fetch(`https://data.gov.il/api/3/action/datastore_search?${params}`,{headers:{accept:'application/json'},signal:AbortSignal.timeout(6500)});
 if(!response.ok)throw Error(`upstream_${response.status}`);const payload=await response.json();
 if(!payload?.success||!payload?.result||!Array.isArray(payload.result.records))throw Error('invalid_upstream_response');
 return payload.result.records;
}
function parseMileageValue(value){
 const raw=String(value??'').trim();if(!raw)return null;
 // Government exports commonly format kilometres with commas, spaces or a trailing unit.
 const digits=raw.replace(/[^0-9]/g,'');if(!digits)return null;
 const n=Number(digits);return Number.isSafeInteger(Math.round(n))&&n>=0&&n<=1500000?Math.round(n):null;
}
function parseEvidenceDate(value){
 const raw=String(value??'').trim();if(!raw)return null;
 let m=raw.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);if(m){const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));return d.getUTCFullYear()===+m[1]&&d.getUTCMonth()===+m[2]-1&&d.getUTCDate()===+m[3]?d.toISOString().slice(0,10):null;}
 m=raw.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})/);if(m){const d=new Date(Date.UTC(+m[3],+m[2]-1,+m[1]));return d.getUTCFullYear()===+m[3]&&d.getUTCMonth()===+m[2]-1&&d.getUTCDate()===+m[1]?d.toISOString().slice(0,10):null;}
 return null;
}
function safeMileage(records){
 const rows=[];for(const r of records){const kmKey=Object.keys(r).find(k=>/(km|kilometr|odometer|נסועה|קילומט)/i.test(k));const dateKey=Object.keys(r).find(k=>/(date|dt|תאריך|מועד)/i.test(k));const km=kmKey?String(r[kmKey]??'').trim():'';const date=dateKey?String(r[dateKey]??'').trim():'';if(km||date)rows.push({date:date||null,mileage:km||null,mileage_numeric:parseMileageValue(km),date_normalized:parseEvidenceDate(date)});}
 return rows.slice(0,50);
}
function analyzeMileageEvidence(entries){
 const usable=(entries||[]).filter(x=>x.date_normalized&&Number.isFinite(x.mileage_numeric)).sort((a,b)=>a.date_normalized.localeCompare(b.date_normalized));
 const unique=[];for(const row of usable){const prev=unique.at(-1);if(prev&&prev.date_normalized===row.date_normalized&&prev.mileage_numeric===row.mileage_numeric)continue;unique.push(row);}
 const findings=[];for(let i=1;i<unique.length;i++){const before=unique[i-1],after=unique[i],delta=after.mileage_numeric-before.mileage_numeric;if(delta < -500)findings.push({code:'odometer_decrease',severity:'review',from_date:before.date_normalized,to_date:after.date_normalized,from_km:before.mileage_numeric,to_km:after.mileage_numeric,difference_km:delta,message:'נמצאה קריאת קילומטראז׳ מאוחרת שנמוכה ביותר מ־500 ק״מ מקריאה קודמת. יש לבדוק מסמכים ונתוני מקור; זו אינה הוכחה לשינוי במד האוץ.'});}
 return {status:unique.length<2?'insufficient_evidence':findings.length?'review_needed':'progression_consistent',usable_readings:unique.length,findings,latest_reading:unique.length?{date:unique.at(-1).date_normalized,mileage:unique.at(-1).mileage_numeric}:null,disclaimer:'הניתוח מבוסס רק על רשומות שניתן היה לזהות בהן תאריך וקילומטראז׳. הוא אינו מאמת את מד האוץ, ורשומות חסרות או שגויות עשויות לשנות את התמונה.'};
}
function safeOwnership(records){
 return {record_count:records.length,events:records.slice(0,50).map(r=>{const dateKey=Object.keys(r).find(k=>/(date|dt|תאריך|מועד)/i.test(k));const typeKey=Object.keys(r).find(k=>/(sug_baalut|baalut|ownership_type|סוג.?בעלות)/i.test(k));return {date:dateKey?String(r[dateKey]??'').trim()||null:null,ownership_type:typeKey?String(r[typeKey]??'').trim()||null:null};}).filter(x=>x.date||x.ownership_type)};
}
function safeRecalls(records){return records.slice(0,50).map(r=>{const out={};for(const [key,value] of Object.entries(r)){if(/^(RECALL_ID|recall_id|RECALL_DESC|recall_desc|DESCRIPTION|description|תיאור|תאריך|DATE|date|MANUFACTURER|manufacturer|יצרן|MODEL|model)$/i.test(key)&&value!==null&&String(value).trim()!=='')out[key]=String(value).trim().slice(0,500);}return out;}).filter(x=>Object.keys(x).length);}

const server=http.createServer(async(req,res)=>{try{
 // Baseline browser security headers are applied consistently to API and static responses.
 res.setHeader('x-content-type-options','nosniff');
 res.setHeader('x-frame-options','DENY');
 res.setHeader('referrer-policy','strict-origin-when-cross-origin');
 res.setHeader('permissions-policy','camera=(), microphone=(), geolocation=()');
 const url=new URL(req.url,'http://localhost'),me=userFor(req);
 if(['POST','PUT','PATCH','DELETE'].includes(req.method)&&!sameOrigin(req))return json(res,403,{error:'origin_rejected'});
 if(req.method==='GET'&&url.pathname==='/api/health')return json(res,200,{ok:true,version:'4.9.66',storage:'sqlite',accounts:true,notifications:true,price_history:true,seller_disclosures:true,vehicle_registry_connector:true});
 if(req.method==='GET'&&url.pathname==='/api/me/team'){
  if(!me)return json(res,401,{error:'login_required'});const membership=teamOwnerForUser(me.id),ownerId=membership?.owner_id||me.id,role=membership?.role||'owner';if(role==='owner'&&sellerPlanFor(me.id).type!=='business')return json(res,403,{error:'business_plan_required'});
  const members=role==='sales'
   ?db.prepare('SELECT m.user_id,m.role,m.created_at,u.name,u.email FROM seller_team_members m JOIN users u ON u.id=m.user_id WHERE m.owner_id=? AND m.user_id=? ORDER BY u.name').all(ownerId,me.id)
   :db.prepare('SELECT m.user_id,m.role,m.created_at,u.name,u.email FROM seller_team_members m JOIN users u ON u.id=m.user_id WHERE m.owner_id=? ORDER BY u.name').all(ownerId);
  const canManage=['owner','admin'].includes(role),invites=canManage?db.prepare("SELECT id,email,role,expires_at,created_at FROM seller_team_invites WHERE owner_id=? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>? ORDER BY created_at DESC").all(ownerId,new Date().toISOString()):[];
  const seats=canManage?sellerSeatUsage(ownerId):null;return json(res,200,{owner_id:ownerId,role,members,invites,can_manage:canManage,seats});
 }
 if(req.method==='POST'&&url.pathname==='/api/me/team/invites'){
  if(!me)return json(res,401,{error:'login_required'});const membership=teamOwnerForUser(me.id),ownerId=membership?.owner_id||me.id,role=membership?.role||'owner';if(sellerPlanFor(ownerId).type!=='business'||!['owner','admin'].includes(role))return json(res,403,{error:'team_permission_denied'});const x=await body(req),email=String(x.email||'').trim().toLowerCase(),inviteRole=String(x.role||'sales');if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||!['admin','sales'].includes(inviteRole))return json(res,400,{error:'invalid_team_invite'});if(email===String(db.prepare('SELECT email FROM users WHERE id=?').get(ownerId)?.email||'').toLowerCase())return json(res,409,{error:'cannot_invite_owner'});const existing=db.prepare('SELECT id FROM users WHERE email=?').get(email);if(existing&&teamOwnerForUser(existing.id))return json(res,409,{error:'already_in_team'});if(existing&&teamMembership(ownerId,existing.id))return json(res,409,{error:'already_team_member'});if(db.prepare("SELECT id FROM seller_team_invites WHERE owner_id=? AND email=? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>?").get(ownerId,email,new Date().toISOString()))return json(res,409,{error:'invite_already_pending'});const raw=randomBytes(32).toString('base64url'),id=randomUUID(),now=new Date(),expires=new Date(now.getTime()+7*86400000).toISOString();db.exec('BEGIN IMMEDIATE');try{const seats=sellerSeatUsage(ownerId);if(!seats.can_invite){db.exec('ROLLBACK');return json(res,409,{error:'team_seat_limit_reached',seat_limit:seats.limit,seat_used:seats.member_count,seat_pending:seats.pending_invites});}db.prepare('INSERT INTO seller_team_invites(id,owner_id,email,role,token_hash,expires_at,created_at) VALUES(?,?,?,?,?,?,?)').run(id,ownerId,email,inviteRole,hash(raw),expires,now.toISOString());db.exec('COMMIT');}catch(error){try{db.exec('ROLLBACK')}catch{}throw error;}return json(res,201,{ok:true,id,email,role:inviteRole,expires_at:expires,invite_token:raw,share_path:'/?team_invite='+encodeURIComponent(raw),delivery:'manual_share_required',seats:sellerSeatUsage(ownerId)});
 }
 if(req.method==='POST'&&url.pathname==='/api/me/team/accept'){
  if(!me)return json(res,401,{error:'login_required'});
  const raw=String((await body(req)).token||'');
  if(!/^[A-Za-z0-9_-]{40,60}$/.test(raw))return json(res,400,{error:'invalid_invite'});
  const now=new Date().toISOString();
  db.exec('BEGIN IMMEDIATE');
  try{
   const invite=db.prepare('SELECT * FROM seller_team_invites WHERE token_hash=? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>?').get(hash(raw),now);
   if(!invite){db.exec('ROLLBACK');return json(res,404,{error:'invite_invalid_or_expired'});}
   if(me.email.toLowerCase()!==invite.email.toLowerCase()){db.exec('ROLLBACK');return json(res,403,{error:'invite_email_mismatch'});}
   if(teamOwnerForUser(me.id)){db.exec('ROLLBACK');return json(res,409,{error:'already_in_team'});}
   if(sellerPlanFor(me.id).type==='business'){db.exec('ROLLBACK');return json(res,409,{error:'business_owner_cannot_join_team'});}
   const seats=sellerSeatUsage(invite.owner_id);if(seats.used>seats.limit){db.exec('ROLLBACK');return json(res,409,{error:'team_seat_limit_reached',seat_limit:seats.limit,seat_used:seats.member_count,seat_pending:seats.pending_invites,seat_reserved:seats.used});}
   db.prepare('INSERT INTO seller_team_members(owner_id,user_id,role,created_at) VALUES(?,?,?,?)').run(invite.owner_id,me.id,invite.role,now);
   const accepted=db.prepare('UPDATE seller_team_invites SET accepted_at=? WHERE id=? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>?').run(now,invite.id,now);
   if(accepted.changes!==1)throw new Error('invite_accept_conflict');
   db.exec('COMMIT');
  }catch(e){try{db.exec('ROLLBACK')}catch{}if(e.code==='SQLITE_CONSTRAINT_UNIQUE'||e.message==='invite_accept_conflict')return json(res,409,{error:'already_in_team'});throw e;}
  const membership=teamOwnerForUser(me.id);
  return json(res,200,{ok:true,owner_id:membership.owner_id,role:membership.role});
 }

 const teamInviteRevoke=url.pathname.match(/^\/api\/me\/team\/invites\/([\w-]+)$/);if(teamInviteRevoke&&req.method==='DELETE'){
  if(!me)return json(res,401,{error:'login_required'});const m=teamOwnerForUser(me.id),ownerId=m?.owner_id||me.id,role=m?.role||'owner';if(!['owner','admin'].includes(role))return json(res,403,{error:'team_permission_denied'});const r=db.prepare("UPDATE seller_team_invites SET revoked_at=? WHERE id=? AND owner_id=? AND accepted_at IS NULL AND revoked_at IS NULL").run(new Date().toISOString(),teamInviteRevoke[1],ownerId);return json(res,200,{ok:true,revoked:r.changes});
 }
 const teamMemberRemove=url.pathname.match(/^\/api\/me\/team\/members\/([\w-]+)$/);if(teamMemberRemove&&req.method==='DELETE'){
  if(!me)return json(res,401,{error:'login_required'});const m=teamOwnerForUser(me.id),ownerId=m?.owner_id||me.id,role=m?.role||'owner';if(!['owner','admin'].includes(role))return json(res,403,{error:'team_permission_denied'});if(teamMemberRemove[1]===me.id)return json(res,400,{error:'cannot_remove_self'});const target=db.prepare('SELECT role FROM seller_team_members WHERE owner_id=? AND user_id=?').get(ownerId,teamMemberRemove[1]);if(!target)return json(res,404,{error:'team_member_not_found'});if(role==='admin'&&target.role==='admin')return json(res,403,{error:'team_permission_denied'});db.exec('BEGIN IMMEDIATE');try{const assigned=db.prepare('SELECT inquiry_id FROM inquiry_assignments WHERE owner_id=? AND assignee_id=?').all(ownerId,teamMemberRemove[1]);const log=db.prepare('INSERT INTO inquiry_activity(id,inquiry_id,seller_id,action,old_value,new_value,created_at,actor_id) VALUES(?,?,?,?,?,?,?,?)');const now=new Date().toISOString();for(const row of assigned)log.run(randomUUID(),row.inquiry_id,ownerId,'assigned_to',teamMemberRemove[1],'',now,me.id);db.prepare('DELETE FROM inquiry_assignments WHERE owner_id=? AND assignee_id=?').run(ownerId,teamMemberRemove[1]);db.prepare('DELETE FROM seller_team_members WHERE owner_id=? AND user_id=?').run(ownerId,teamMemberRemove[1]);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}return json(res,200,{ok:true,removed:true});
 }
 const assignInquiry=url.pathname.match(/^\/api\/me\/inquiries\/([\w-]+)\/assignment$/);if(assignInquiry&&req.method==='PUT'){
  if(!me)return json(res,401,{error:'login_required'});const permission=inquiryPermission(assignInquiry[1],me.id);if(!permission||!['owner','admin'].includes(permission.role))return json(res,404,{error:'inquiry_not_found'});const x=await body(req),assignee=String(x.assignee_id||'');const previous=db.prepare('SELECT assignee_id FROM inquiry_assignments WHERE inquiry_id=? AND owner_id=?').get(assignInquiry[1],permission.owner_id);if(!assignee){if(previous){const now=new Date().toISOString();db.prepare('DELETE FROM inquiry_assignments WHERE inquiry_id=? AND owner_id=?').run(assignInquiry[1],permission.owner_id);db.prepare('INSERT INTO inquiry_activity(id,inquiry_id,seller_id,action,old_value,new_value,created_at,actor_id) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),assignInquiry[1],permission.owner_id,'assigned_to',previous.assignee_id,'',now,me.id);}return json(res,200,{ok:true,assignee_id:null});}const member=teamMembership(permission.owner_id,assignee);if(!member||member.role==='owner')return json(res,400,{error:'invalid_assignee'});const now=new Date().toISOString();db.prepare('INSERT INTO inquiry_assignments(inquiry_id,owner_id,assignee_id,assigned_by,assigned_at) VALUES(?,?,?,?,?) ON CONFLICT(inquiry_id) DO UPDATE SET assignee_id=excluded.assignee_id,assigned_by=excluded.assigned_by,assigned_at=excluded.assigned_at').run(assignInquiry[1],permission.owner_id,assignee,me.id,now);db.prepare('INSERT INTO inquiry_activity(id,inquiry_id,seller_id,action,old_value,new_value,created_at,actor_id) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),assignInquiry[1],permission.owner_id,'assigned_to',previous?.assignee_id||'',assignee,now,me.id);return json(res,200,{ok:true,assignee_id:assignee,assigned_at:now});
 }
 if(req.method==='GET'&&url.pathname==='/api/me/seller-profile'){
  if(!me)return json(res,401,{error:'login_required'});
  const profile=db.prepare('SELECT business_name,about,city,website,public_phone,updated_at FROM seller_profiles WHERE user_id=?').get(me.id)||{business_name:'',about:'',city:me.preferred_city||'',website:'',public_phone:0,updated_at:null};
  return json(res,200,{profile:{...profile,public_phone:!!profile.public_phone},account:{name:me.name,seller_type:me.seller_type||'private'}});
 }
 if(req.method==='PUT'&&url.pathname==='/api/me/seller-profile'){
  if(!me)return json(res,401,{error:'login_required'});
  const x=await body(req),businessName=String(x.business_name||'').trim().slice(0,100),about=String(x.about||'').trim().slice(0,800),city=String(x.city||'').trim().slice(0,80),website=String(x.website||'').trim().slice(0,200),publicPhone=x.public_phone===true||x.public_phone===1;
  if(website&&!/^https:\/\//i.test(website))return json(res,400,{error:'invalid_website',message:'קישור לאתר חייב להתחיל ב־https://'});
  if(!city&&me.seller_type==='business')return json(res,400,{error:'city_required',message:'יש לציין עיר או אזור פעילות לעסק.'});
  const now=new Date().toISOString();
  db.prepare(`INSERT INTO seller_profiles(user_id,business_name,about,city,website,public_phone,updated_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET business_name=excluded.business_name,about=excluded.about,city=excluded.city,website=excluded.website,public_phone=excluded.public_phone,updated_at=excluded.updated_at`).run(me.id,businessName,about,city,website,publicPhone?1:0,now);
  return json(res,200,{ok:true,updated_at:now,message:'פרופיל המוכר נשמר.'});
 }
 const publicSeller=url.pathname.match(/^\/api\/sellers\/([\w-]+)$/);
 if(req.method==='GET'&&publicSeller){
  const seller=db.prepare(`SELECT u.id,u.name,u.seller_type,p.business_name,p.about,p.city,p.website,p.public_phone,p.updated_at FROM users u LEFT JOIN seller_profiles p ON p.user_id=u.id WHERE u.id=?`).get(publicSeller[1]);
  if(!seller)return json(res,404,{error:'seller_not_found'});
  const listings=db.prepare(`SELECT l.id,l.make,l.model,l.year,l.price,l.mileage,l.owners,l.city,l.description,l.body_type,l.fuel_type,l.transmission,l.created_at,COALESCE(l.completeness_score,0) AS completeness_score,(SELECT COUNT(*) FROM listing_images i WHERE i.listing_id=l.id) AS image_count FROM listings l WHERE l.seller_id=? AND l.status='published' ORDER BY l.created_at DESC LIMIT 60`).all(seller.id);
  const plan=sellerPlanFor(seller.id);
  return json(res,200,{seller:{id:seller.id,name:seller.business_name||seller.name,type:seller.seller_type==='business'?'business':'private',plan:plan.label,about:seller.about||'',city:seller.city||'',website:seller.website||'',phone:seller.public_phone?db.prepare('SELECT phone FROM users WHERE id=?').get(seller.id)?.phone||null:null},listings:listings.map(x=>({...x,images:imagesFor(x.id)})),count:listings.length,notice:'פרטי העסק והמודעות נמסרו על ידי המוכר ואינם אימות מטעם AutoMarket.'});
 }
 if(req.method==='GET'&&url.pathname==='/api/inspection-centers'){
  const location=String(url.searchParams.get('location')||'').trim().slice(0,100),radiusRaw=Number(url.searchParams.get('radius')||25),radius=Math.max(5,Math.min(50,Number.isFinite(radiusRaw)?radiusRaw:25));
  if(location.length<2||/[\u0000-\u001f\u007f]/.test(location))return json(res,400,{error:'location_required',message:'יש להזין עיר או יישוב תקין לחיפוש מכוני בדיקה.'});
  if(limited(`inspection:${req.socket.remoteAddress}`,8))return json(res,429,{error:'rate_limited',message:'בוצעו יותר מדי חיפושים. נסו שוב מאוחר יותר.'});
  const cacheKey=`${location.toLocaleLowerCase('he')}|${radius}`,cached=inspectionCache.get(cacheKey);if(cached&&cached.expires>Date.now()){inspectionCache.delete(cacheKey);inspectionCache.set(cacheKey,cached);return json(res,200,{...cached.data,cached:true});}if(cached)inspectionCache.delete(cacheKey);
  try{
   const geoUrl=new URL('https://nominatim.openstreetmap.org/search');geoUrl.searchParams.set('q',location+', Israel');geoUrl.searchParams.set('format','jsonv2');geoUrl.searchParams.set('limit','1');
   const geoRes=await fetch(geoUrl,{headers:{'user-agent':'AutoMarket/3.18 (inspection center discovery)','accept':'application/json'},signal:AbortSignal.timeout(6500)});if(!geoRes.ok)throw Error('geocoder_unavailable');const geo=await geoRes.json();if(!Array.isArray(geo)||!geo.length)return json(res,404,{error:'location_not_found',message:'לא נמצא מיקום מתאים. אפשר לנסות שם עיר או יישוב אחר.'});
   const lat=Number(geo[0].lat),lon=Number(geo[0].lon);if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat < -90||lat > 90||lon < -180||lon > 180)throw Error('invalid_geocoder_coordinates');const meters=radius*1000;
   const query=`[out:json][timeout:15];(nwr[amenity=vehicle_inspection](around:${meters},${lat},${lon});nwr[shop=vehicle_inspection](around:${meters},${lat},${lon});nwr[shop=car_repair]["service:vehicle:inspection"~"^(yes|designated|permissive)$",i](around:${meters},${lat},${lon});nwr[shop=car]["service:vehicle:inspection"~"^(yes|designated|permissive)$",i](around:${meters},${lat},${lon}););out center tags;`;
   const overpass=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded;charset=UTF-8','accept':'application/json'},body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(16000)});if(!overpass.ok)throw Error('places_unavailable');const payload=await overpass.json();
   const rad=x=>x*Math.PI/180,dist=(a,b)=>{const dlat=rad(b.lat-lat),dlon=rad(b.lon-lon),v=Math.sin(dlat/2)**2+Math.cos(rad(lat))*Math.cos(rad(b.lat))*Math.sin(dlon/2)**2;return 6371*2*Math.atan2(Math.sqrt(v),Math.sqrt(1-v));};
   const items=(payload.elements||[]).map(el=>{const tags=el.tags||{},point={lat:el.lat??el.center?.lat,lon:el.lon??el.center?.lon};if(!Number.isFinite(point.lat)||!Number.isFinite(point.lon))return null;const name=tags.name||tags['name:he']||'מכון בדיקה ללא שם במאגר';const address=[tags['addr:street'],tags['addr:housenumber'],tags['addr:city']].filter(Boolean).join(' ');const km=dist(point);const inspectionTag=tags['service:vehicle:inspection']||null;const dedicated=tags.amenity==='vehicle_inspection'||tags.shop==='vehicle_inspection';return {id:`osm-${el.type}-${el.id}`,name,address:address||null,city:tags['addr:city']||null,phone:safeContactPhone(tags.phone||tags['contact:phone']),website:safeExternalHttpUrl(tags.website||tags['contact:website']),opening_hours:tags.opening_hours||null,operator:tags.operator||null,brand:tags.brand||null,inspection_service:dedicated?'dedicated_facility':inspectionTag?'explicit_service_tag':'unknown',inspection_service_tag:inspectionTag,distance_km:Math.round(km*10)/10,map_url:`https://www.openstreetmap.org/?mlat=${point.lat}&mlon=${point.lon}#map=17/${point.lat}/${point.lon}`,source:'OpenStreetMap',source_url:`https://www.openstreetmap.org/${el.type}/${el.id}`};}).filter(Boolean).sort((a,b)=>a.distance_km-b.distance_km).slice(0,40);
   const data={location,center:{lat,lon},radius_km:radius,items,source:{name:'OpenStreetMap',attribution:'© OpenStreetMap contributors',retrieved_at:new Date().toISOString()},notice:'המאגר עשוי להיות חלקי. תוצאה אינה אישור שהמכון מבצע בדיקת קנייה. יש להתקשר למכון ולוודא שירות, מחיר וזמינות.',maps_search_url:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('מכון בדיקת רכב '+location)}`};cacheInspection(cacheKey,data);return json(res,200,{...data,cached:false});
  }catch{return json(res,503,{error:'inspection_search_unavailable',message:'שירות איתור המכונים אינו זמין כרגע. אפשר לפתוח חיפוש מפות חיצוני.',maps_search_url:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('מכון בדיקת רכב '+location)}`,source:'OpenStreetMap'});}
 }
 if(req.method==='GET'&&url.pathname==='/api/vehicle-registry/status')return json(res,200,{provider:'Israel Government Open Data · data.gov.il CKAN',resources:Object.fromEntries(Object.entries(VEHICLE_RESOURCES).map(([k,v])=>[k,{resource_id:v.id,label:v.label,source_url:v.url}])),configured:true,connection_mode:'on_demand',live_status:'not_checked',scope:'public technical vehicle fields; ownership output excludes personal identifiers',personal_data:false,persisted:false,disclaimer:'המידע מגיע ממאגרים פתוחים. אין בכך אישור ממשלתי לשירות או הבטחה לשלמות ולעדכניות הרשומות.'});
 const registryReportRoute=url.pathname.match(/^\/api\/vehicle-registry\/(\d{7,8})\/report$/);if(registryReportRoute&&req.method==='GET'){
  const plate=registryReportRoute[1];if(limited(`registry-report:${req.socket.remoteAddress}`,5))return json(res,429,{error:'rate_limited',message:'בוצעו יותר מדי בדיקות. נסו שוב מאוחר יותר.'});
  const keys=['active','mileage','ownership','recalls'];const settled=await Promise.all(keys.map(async key=>{const config=VEHICLE_RESOURCES[key];try{const records=await queryVehicleResource(config,plate);return {key,config,status:records.length?'records_found':'no_records',records};}catch(e){return {key,config,status:'source_unavailable',records:[]};}}));
  const result={};for(const item of settled){const {key,config,records,status}=item;const provenance={source:'data.gov.il',publisher:'משרד התחבורה והבטיחות בדרכים',resource_id:config.id,source_url:config.url,retrieved_at:new Date().toISOString(),status,record_count:records.length};
   if(key==='active'){const r=records[0];if(!r){result.vehicle={status,provenance};continue;}const pick=(...names)=>{for(const n of names){const v=r[n];if(v!==undefined&&v!==null&&String(v).trim()!=='')return String(v).trim();}return null;};result.vehicle={status:'record_found',data:{make:pick('tozeret_nm'),model:pick('kinuy_mishari','degem_nm'),model_code:pick('degem_cd'),year:Number(pick('shnat_yitzur'))||null,trim:pick('ramat_gimur'),vehicle_type:pick('sug_degem'),first_registration:pick('moed_aliya_lakvish'),last_test:pick('mivchan_acharon_dt'),color:pick('tzeva_rechev')},provenance};}
   else if(key==='mileage'){const entries=safeMileage(records);result.mileage={status,entries,analysis:analyzeMileageEvidence(entries),provenance,notice:records.length&&!entries.length?'נמצאו רשומות אך מבנה השדות אינו מאפשר להציג בבטחה ערכי קילומטראז׳.':null};}
   else if(key==='ownership')result.ownership={status,summary:safeOwnership(records),provenance,notice:'מוצגים רק תאריך וסוג בעלות ככל שהם זמינים. פרטי בעלים ומזהים אישיים אינם מוחזרים.'};
   else result.recalls={status,items:safeRecalls(records),provenance,notice:records.length&&!safeRecalls(records).length?'נמצאו רשומות ריקול אך לא זוהו שדות תיאור מאושרים להצגה.':null};
  }
  return json(res,200,{status:'report_generated',plate_lookup_persisted:false,personal_identifiers_returned:false,retrieved_at:new Date().toISOString(),sources:result,limitations:['היסטוריית קילומטראז׳ וסוגי בעלות עשויה להיות חלקית ותלויה בכיסוי המאגר.','אין להסיק מהיעדר רשומה שלא היו אירועים או שהרכב נקי מתקלות.','המידע אינו כולל אימות תאונות, שעבודים, גניבה או מצב מכני.','נתוני המקור עשויים להיות לא מעודכנים או לא שלמים.']});
 }
 const registryRoute=url.pathname.match(/^\/api\/vehicle-registry\/(\d{7,8})$/);if(registryRoute&&req.method==='GET'){
  const plate=registryRoute[1];if(limited(`registry:${req.socket.remoteAddress}`,10))return json(res,429,{error:'rate_limited',message:'בוצעו יותר מדי בדיקות. נסו שוב מאוחר יותר.'});
  const resource=process.env.VEHICLE_REGISTRY_RESOURCE||'053cea08-09bc-40ec-8f7a-156f0677aff3';
  const params=new URLSearchParams({resource_id:resource,limit:'1',filters:JSON.stringify({mispar_rechev:Number(plate)})});
  let payload;try{const response=await fetch(`https://data.gov.il/api/3/action/datastore_search?${params}`,{headers:{accept:'application/json'},signal:AbortSignal.timeout(6500)});if(!response.ok)throw Error(`upstream_${response.status}`);payload=await response.json();if(!payload?.success||!payload?.result||!Array.isArray(payload.result.records))throw Error('invalid_upstream_response');}catch(e){return json(res,503,{error:'registry_unavailable',message:'מאגר המידע הממשלתי אינו זמין כרגע. לא בוצע אימות.',source:'data.gov.il',retrieved_at:null});}
  const raw=payload.result.records[0];if(!raw)return json(res,404,{error:'vehicle_not_found',message:'לא נמצאה רשומה פעילה במאגר שנבדק. אין להסיק מכך שהרכב אינו קיים או אינו רשום.',source:'data.gov.il',retrieved_at:new Date().toISOString()});
  const pick=(...keys)=>{for(const k of keys){const v=raw[k];if(v!==undefined&&v!==null&&String(v).trim()!=='')return String(v).trim();}return null;};
  const vehicle={make:pick('tozeret_nm'),model:pick('kinuy_mishari','degem_nm'),model_code:pick('degem_cd'),year:Number(pick('shnat_yitzur'))||null,trim:pick('ramat_gimur'),vehicle_type:pick('sug_degem'),first_registration:pick('moed_aliya_lakvish'),last_test:pick('mivchan_acharon_dt'),color:pick('tzeva_rechev'),front_tire:pick('zmig_kidmi'),rear_tire:pick('zmig_ahori')};
  return json(res,200,{status:'record_found',vehicle,provenance:{source:'data.gov.il',publisher:'משרד התחבורה והבטיחות בדרכים',resource_id:resource,source_url:'https://data.gov.il/dataset/private-and-commercial-vehicles',retrieved_at:new Date().toISOString(),record_fields:'government_open_data',verified_against_source:true,personal_data_included:false,stored_by_automarket:false},disclaimer:'הנתונים משקפים את הרשומה במאגר הפתוח בעת השליפה בלבד. הם אינם כוללים מידע על תאונות, שעבודים, גניבה, בעלים פרטיים או מצב מכני, ואינם תחליף לבדיקה מקצועית. AutoMarket אינו שירות ממשלתי ואינו מוסמך מטעם משרד התחבורה.'});
 }
 if(req.method==='POST'&&url.pathname==='/api/auth/register'){
  if(limited(`reg:${req.socket.remoteAddress}`,5))return json(res,429,{error:'rate_limited'});
  const x=await body(req),name=String(x.name||'').trim(),email=String(x.email||'').trim().toLowerCase(),phone=String(x.phone||'').trim(),password=String(x.password||'');
  if(name.length<2||name.length>80||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>190||!/^\+?[0-9 ()-]{8,20}$/.test(phone)||password.length<10||password.length>200)return json(res,400,{error:'invalid_registration',message:'יש להזין שם, אימייל וטלפון תקינים וסיסמה בת 10 תווים לפחות'});
  if(db.prepare('SELECT 1 FROM users WHERE email=?').get(email))return json(res,409,{error:'email_exists'});
  const id=randomUUID(),salt=randomBytes(16).toString('hex'),derived=await scrypt(password,salt,64),password_hash=`scrypt$${salt}$${derived.toString('hex')}`;
  db.prepare('INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,phone,password_hash,new Date().toISOString());
  const t=randomBytes(32).toString('base64url'),now=Date.now();db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(hash(t),id,new Date(now+7*864e5).toISOString(),new Date(now).toISOString());setCookie(res,t);return json(res,201,{user:{id,name,email,phone,preferred_city:''}});
 }
 if(req.method==='POST'&&url.pathname==='/api/auth/login'){
  if(limited(`login:${req.socket.remoteAddress}`,10))return json(res,429,{error:'rate_limited'});
  const x=await body(req),email=String(x.email||'').trim().toLowerCase(),password=String(x.password||'');const u=db.prepare('SELECT * FROM users WHERE email=?').get(email);
  let ok=false;if(u){const p=u.password_hash.split('$');if(p.length===3&&p[0]==='scrypt'){const d=await scrypt(password,p[1],64);const expected=Buffer.from(p[2],'hex');ok=expected.length===d.length&&timingSafeEqual(expected,d);}}
  if(!ok)return json(res,401,{error:'invalid_credentials',message:'האימייל או הסיסמה אינם נכונים'});
  const t=randomBytes(32).toString('base64url'),now=Date.now();db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(hash(t),u.id,new Date(now+7*864e5).toISOString(),new Date(now).toISOString());setCookie(res,t);return json(res,200,{user:{id:u.id,name:u.name,email:u.email,phone:u.phone,preferred_city:u.preferred_city||''}});
 }
 if(req.method==='POST'&&url.pathname==='/api/auth/logout'){const t=cookie(req);if(t)db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hash(t));clearCookie(res);return json(res,200,{ok:true});}
 if(req.method==='POST'&&url.pathname==='/api/auth/logout-all'){
  if(!me)return json(res,401,{error:'login_required'});
  const revoked=db.prepare('DELETE FROM sessions WHERE user_id=?').run(me.id).changes;
  clearCookie(res);
  return json(res,200,{ok:true,revoked_sessions:revoked});
 }
 if(req.method==='GET'&&url.pathname==='/api/auth/me')return me?json(res,200,{user:me}):json(res,200,{user:null});
 if(req.method==='GET'&&url.pathname==='/api/me/plan'){if(!me)return json(res,401,{error:'login_required'});if(teamOwnerForUser(me.id))return json(res,403,{error:'team_plan_restricted'});return json(res,200,sellerUsage(me.id));}
 if(req.method==='POST'&&url.pathname==='/api/me/plan-request'){
  if(!me)return json(res,401,{error:'login_required'});if(teamOwnerForUser(me.id))return json(res,403,{error:'team_plan_restricted'});const x=await body(req),plan=String(x.plan||'');if(!['basic','advanced','premium'].includes(plan))return json(res,400,{error:'invalid_plan'});const pending=db.prepare("SELECT id,requested_plan,created_at FROM seller_plan_requests WHERE user_id=? AND status='pending' ORDER BY created_at DESC LIMIT 1").get(me.id);if(pending)return json(res,409,{error:'request_pending',request:pending,message:'כבר קיימת בקשת חבילה שממתינה לבדיקה.'});const id=randomUUID(),created=new Date().toISOString();db.prepare("INSERT INTO seller_plan_requests(id,user_id,requested_plan,status,created_at) VALUES(?,?,?,'pending',?)").run(id,me.id,plan,created);return json(res,201,{ok:true,request:{id,plan,status:'pending',created_at:created},message:'הבקשה התקבלה. החבילה תעודכן רק לאחר בדיקה ואישור של צוות האתר.'});
 }
 if(req.method==='GET'&&url.pathname==='/api/me/plan-request'){if(!me)return json(res,401,{error:'login_required'});if(teamOwnerForUser(me.id))return json(res,403,{error:'team_plan_restricted'});return json(res,200,{request:db.prepare("SELECT id,requested_plan,status,created_at,reviewed_at,admin_note FROM seller_plan_requests WHERE user_id=? ORDER BY created_at DESC LIMIT 1").get(me.id)||null});}

 if(req.method==='GET'&&url.pathname==='/api/me/preferences')return me?json(res,200,{preferred_city:me.preferred_city||''}):json(res,401,{error:'login_required'});
 if(req.method==='POST'&&url.pathname==='/api/me/preferences'){
  if(!me)return json(res,401,{error:'login_required'});const x=await body(req),city=String(x.preferred_city||'').trim();if(city.length>80)return json(res,400,{error:'invalid_city',message:'שם היישוב ארוך מדי.'});db.prepare('UPDATE users SET preferred_city=? WHERE id=?').run(city,me.id);return json(res,200,{ok:true,preferred_city:city});
 }

 if(req.method==='POST'&&url.pathname==='/api/listings/quality'){const x=await body(req);if(!validListing(x))return json(res,400,{error:'invalid_listing'});return json(res,200,assessListing(x));}
 const valuationRoute=url.pathname.match(/^\/api\/listings\/([\w-]+)\/valuation$/);if(valuationRoute&&req.method==='GET'){const listing=db.prepare("SELECT id,make,model,year,price,mileage FROM listings WHERE id=? AND status='published'").get(valuationRoute[1]);if(!listing)return json(res,404,{error:'listing_not_found'});return json(res,200,{valuation:valuationFor(listing)});}
 const publicListing=url.pathname.match(/^\/api\/listings\/([\w-]+)$/);if(publicListing&&req.method==='GET'){
  const listing=db.prepare("SELECT id,make,model,year,price,mileage,owners,city,description,body_type,fuel_type,transmission,created_at,updated_at,seller_id,completeness_score,CASE WHEN seller_id=? THEN 1 ELSE 0 END AS is_own FROM listings WHERE id=? AND status='published'").get(me?.id||'',publicListing[1]);if(!listing)return json(res,404,{error:'listing_not_found'});const priceHistory=db.prepare('SELECT old_price,new_price,recorded_at FROM listing_price_history WHERE listing_id=? ORDER BY recorded_at DESC LIMIT 20').all(listing.id);const disclosure=db.prepare('SELECT accident_history,service_history,test_until,known_faults,declared_at FROM listing_disclosures WHERE listing_id=?').get(listing.id)||{accident_history:'unknown',service_history:'unknown',test_until:'',known_faults:'',declared_at:null};return json(res,200,{item:{...listing,images:imagesFor(listing.id),price_history:priceHistory,disclosure:{...disclosure,source:'seller_declaration',verified:false},verification:{status:'not_verified',message:'פרטי הרכב נמסרו על ידי המוכר ולא אומתו מול מקור חיצוני.'}}});
 }
 if(req.method==='POST'&&url.pathname==='/api/listing-views'){
  const x=await body(req),listingId=String(x.listing_id||'');if(!/^[\w-]{8,80}$/.test(listingId))return json(res,400,{error:'invalid_listing_id'});if(limited(`listing-view:${req.socket.remoteAddress}`,240))return json(res,429,{error:'rate_limited'});const listing=db.prepare("SELECT id,seller_id FROM listings WHERE id=? AND status='published'").get(listingId),viewerOwnerId=me?(teamOwnerForUser(me.id)?.owner_id||me.id):null;if(!listing||listing.seller_id&&listing.seller_id===viewerOwnerId)return json(res,404,{error:'listing_not_found'});const now=new Date(),day=now.toISOString().slice(0,10),ua=String(req.headers['user-agent']||'').slice(0,300),viewerHash=createHmac('sha256',analyticsHashSecret).update(`${req.socket.remoteAddress||''}|${ua}|${day}`).digest('hex');const result=db.prepare('INSERT OR IGNORE INTO listing_views(id,listing_id,viewer_hash,view_date,created_at) VALUES(?,?,?,?,?)').run(randomUUID(),listingId,viewerHash,day,now.toISOString());return json(res,200,{ok:true,recorded:result.changes===1});
 }
 if(req.method==='GET'&&url.pathname==='/api/listings'){
  const q=(url.searchParams.get('q')||'').slice(0,80),normalizeSearchText=value=>String(value||'').normalize('NFD').replace(/[\u0591-\u05C7]/gu,'').normalize('NFC').toLocaleLowerCase('he-IL'),qTokens=[...new Set(normalizeSearchText(q).split(/[\s,.;:|/\\_-]+/u).map(x=>x.trim()).filter(x=>x.length>=1))].slice(0,6),make=(url.searchParams.get('make')||'').slice(0,60),city=(url.searchParams.get('city')||'').slice(0,60),bodyType=(url.searchParams.get('bodyType')||'').slice(0,40),fuelType=(url.searchParams.get('fuelType')||'').slice(0,40),sellerType=['private','business'].includes(url.searchParams.get('sellerType'))?url.searchParams.get('sellerType'):'',transmission=(url.searchParams.get('transmission')||'').slice(0,40),sort=url.searchParams.get('sort')||'newest';
  for(const [minKey,maxKey] of [['minPrice','maxPrice'],['minYear','maxYear'],['minMileage','maxMileage']]){const minRaw=url.searchParams.get(minKey),maxRaw=url.searchParams.get(maxKey),minValue=minRaw==null||minRaw===''?null:Number(minRaw),maxValue=maxRaw==null||maxRaw===''?null:Number(maxRaw);if(minValue!==null&&(!Number.isFinite(minValue)||minValue<0)||maxValue!==null&&(!Number.isFinite(maxValue)||maxValue<0)||minValue!==null&&maxValue!==null&&minValue>maxValue)return json(res,400,{error:'invalid_search_range',field:minValue!==null&&maxValue!==null&&minValue>maxValue?minKey:(!Number.isFinite(minValue)||minValue<0?minKey:maxKey),message:'טווח החיפוש אינו תקין. יש לבדוק ערכי מינימום ומקסימום.'});}
  const relevanceOrder=qTokens.length?`(${qTokens.map(()=>'(CASE WHEN LOWER(l.make)=? THEN 10 WHEN LOWER(l.make) LIKE ? THEN 7 ELSE 0 END + CASE WHEN LOWER(l.model)=? THEN 9 WHEN LOWER(l.model) LIKE ? THEN 6 ELSE 0 END + CASE WHEN LOWER(l.city)=? THEN 5 WHEN LOWER(l.city) LIKE ? THEN 3 ELSE 0 END + CASE WHEN LOWER(l.description) LIKE ? THEN 1 ELSE 0 END)').join(' + ')}) DESC,l.created_at DESC,l.id DESC`:'l.created_at DESC,l.id DESC';
  const relevanceArgs=qTokens.flatMap(term=>[term,`${term}%`,term,`${term}%`,term,`${term}%`,`%${term}%`]);
  const orderBy=({newest:'l.created_at DESC,l.id DESC',relevance:relevanceOrder,price_asc:'l.price ASC,l.created_at DESC,l.id DESC',price_desc:'l.price DESC,l.created_at DESC,l.id DESC',mileage_asc:'l.mileage ASC,l.created_at DESC,l.id DESC',year_desc:'l.year DESC,l.created_at DESC,l.id DESC',info_desc:'COALESCE(l.completeness_score,0) DESC,(SELECT COUNT(*) FROM listing_images qi WHERE qi.listing_id=l.id) DESC,l.created_at DESC,l.id DESC',price_drop:'CASE WHEN (SELECT ph.new_price FROM listing_price_history ph WHERE ph.listing_id=l.id ORDER BY ph.recorded_at DESC,ph.id DESC LIMIT 1)=l.price AND (SELECT ph.old_price FROM listing_price_history ph WHERE ph.listing_id=l.id ORDER BY ph.recorded_at DESC,ph.id DESC LIMIT 1)>l.price THEN 0 ELSE 1 END,COALESCE((SELECT ph.old_price-l.price FROM listing_price_history ph WHERE ph.listing_id=l.id ORDER BY ph.recorded_at DESC,ph.id DESC LIMIT 1),0) DESC,l.created_at DESC,l.id DESC'})[sort]||'l.created_at DESC,l.id DESC';
  const minPrice=Number(url.searchParams.get('minPrice'))||0,maxPrice=Number(url.searchParams.get('maxPrice'))||10000001,minYear=Number(url.searchParams.get('minYear'))||1980,maxYear=Number(url.searchParams.get('maxYear'))||new Date().getFullYear()+1,minMileage=Number(url.searchParams.get('minMileage'))||0,maxMileage=Number(url.searchParams.get('maxMileage'))||1000001,maxOwnersRaw=url.searchParams.get('maxOwners'),maxOwners=maxOwnersRaw==null||maxOwnersRaw===''?100:Math.max(0,Math.min(100,Number(maxOwnersRaw)||0)),withPhotos=url.searchParams.get('withPhotos')==='1'?1:0;
  const textWhere=qTokens.map(()=>`(LOWER(l.make) LIKE ? OR LOWER(l.model) LIKE ? OR LOWER(l.city) LIKE ? OR LOWER(l.description) LIKE ?)`).join(' AND ')||'1=1';
  const where=`l.status='published' AND ${textWhere} AND l.make LIKE ? AND l.city LIKE ? AND l.price BETWEEN ? AND ? AND l.year BETWEEN ? AND ? AND l.mileage>=? AND l.mileage<=? AND l.owners<=? AND (?='' OR seller_user.seller_type=?) AND (?='' OR l.body_type=?) AND (?='' OR l.fuel_type=?) AND (?='' OR l.transmission=?) AND (?=0 OR EXISTS(SELECT 1 FROM listing_images pi WHERE pi.listing_id=l.id))`;
  const textArgs=qTokens.flatMap(term=>Array(4).fill(`%${term}%`));
  const filterArgs=[...textArgs,`%${make}%`,`%${city}%`,Math.max(0,minPrice),Math.min(10000000,maxPrice),Math.max(1980,minYear),Math.min(new Date().getFullYear()+1,maxYear),Math.max(0,Math.min(1000000,minMileage)),Math.max(0,Math.min(1000000,maxMileage)),maxOwners,sellerType,sellerType,bodyType,bodyType,fuelType,fuelType,transmission,transmission,withPhotos];
  const offset=Math.max(0,Math.min(100000,Math.floor(Number(url.searchParams.get('offset'))||0))),limit=Math.max(1,Math.min(48,Math.floor(Number(url.searchParams.get('limit'))||24)));
  const joins='FROM listings l LEFT JOIN users seller_user ON seller_user.id=l.seller_id';
  const total=db.prepare(`SELECT COUNT(*) AS total ${joins} WHERE ${where}`).get(...filterArgs).total;
  const rows=db.prepare(`SELECT l.id,l.seller_id,l.make,l.model,l.year,l.price,l.mileage,l.owners,l.city,l.description,l.body_type,l.fuel_type,l.transmission,l.created_at,COALESCE(l.completeness_score,0) AS completeness_score,(SELECT COUNT(*) FROM listing_images qi WHERE qi.listing_id=l.id) AS image_count,(SELECT CASE WHEN ph.new_price=l.price AND ph.old_price>ph.new_price THEN ph.old_price ELSE NULL END FROM listing_price_history ph WHERE ph.listing_id=l.id ORDER BY ph.recorded_at DESC,ph.id DESC LIMIT 1) AS previous_price,CASE WHEN l.seller_id=? THEN 1 ELSE 0 END AS is_own,CASE WHEN EXISTS(SELECT 1 FROM favorites f WHERE f.user_id=? AND f.listing_id=l.id) THEN 1 ELSE 0 END AS is_favorite,COALESCE(seller_user.seller_type,'private') AS seller_type,CASE WHEN seller_user.seller_type='business' THEN COALESCE(NULLIF(seller_profile.business_name,''),seller_user.name,'') ELSE '' END AS seller_display_name,(SELECT d.accident_history FROM listing_disclosures d WHERE d.listing_id=l.id) AS accident_history,(SELECT d.service_history FROM listing_disclosures d WHERE d.listing_id=l.id) AS service_history,(SELECT d.test_until FROM listing_disclosures d WHERE d.listing_id=l.id) AS test_until,(SELECT d.known_faults FROM listing_disclosures d WHERE d.listing_id=l.id) AS known_faults ${joins} LEFT JOIN seller_profiles seller_profile ON seller_profile.user_id=l.seller_id WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`).all(me?.id||'',me?.id||'',...filterArgs,...(sort==='relevance'?relevanceArgs:[]),limit,offset);
  const items=rows.map(x=>({...x,disclosure:{accident_history:x.accident_history||'unknown',service_history:x.service_history||'unknown',test_until:x.test_until||'',known_faults:x.known_faults||'',source:'seller_declaration',verified:false},images:imagesFor(x.id)}));return json(res,200,url.searchParams.has('offset')||url.searchParams.has('limit')?{items,total,offset,limit,has_more:offset+rows.length<total}:{items});
 }
 if(req.method==='POST'&&url.pathname==='/api/listings'){
  if(!me)return json(res,401,{error:'login_required'});
  const tm=teamOwnerForUser(me.id),role=tm?.role||'owner',ownerId=tm?.owner_id||me.id;
  if(!['owner','admin'].includes(role))return json(res,403,{error:'team_listing_restricted'});
  const x=await body(req);if(!validListing(x))return json(res,400,{error:'invalid_listing'});
  let disclosureInput;try{disclosureInput=normalizeDisclosure(x.disclosure||x);}catch{return json(res,400,{error:'invalid_disclosure_date'});}
  const id=randomUUID(),created=new Date().toISOString(),quality=assessListing(x),reviewSignals=quality.consistency;
  db.exec('BEGIN IMMEDIATE');
  try{
   const usage=sellerUsage(ownerId);
   if(!usage.can_publish){db.exec('ROLLBACK');return json(res,409,{error:'listing_quota_reached',message:`הגעת למכסת ${usage.limit} המודעות בחבילת ${usage.label}.`,usage});}
   db.prepare(`INSERT INTO listings(id,make,model,year,price,mileage,owners,city,description,phone,body_type,fuel_type,transmission,status,created_at,seller_id,quality_json,completeness_score,review_signals_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,'pending_review',?,?,?,?,?)`).run(id,x.make.trim(),x.model.trim(),+x.year,+x.price,+x.mileage,+x.owners,x.city.trim(),x.description.trim(),x.phone.trim(),vehicleAttribute(x.body_type,vehicleAttributeOptions.body_type),vehicleAttribute(x.fuel_type,vehicleAttributeOptions.fuel_type),vehicleAttribute(x.transmission,vehicleAttributeOptions.transmission),created,ownerId,JSON.stringify(quality),quality.completenessScore,JSON.stringify(reviewSignals));
   db.prepare('INSERT INTO listing_activity(id,listing_id,owner_id,actor_id,action,old_value,new_value,created_at) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),id,ownerId,me.id,'created','','pending_review',created);
   const disclosure=saveDisclosure(id,disclosureInput);db.exec('COMMIT');
   return json(res,201,{id,status:'pending_review',quality,disclosure,message:'המודעה התקבלה וממתינה לבדיקה'});
  }catch(error){try{db.exec('ROLLBACK')}catch{}throw error;}
 }
 if(req.method==='GET'&&url.pathname==='/api/me/listings'){
  if(!me)return json(res,401,{error:'login_required'});const tm=teamOwnerForUser(me.id),role=tm?.role||'owner',ownerId=tm?.owner_id||me.id;if(!['owner','admin'].includes(role))return json(res,403,{error:'team_listing_restricted'});
  const usage=sellerUsage(ownerId),items=db.prepare(`SELECT id,make,model,year,price,mileage,owners,city,description,phone,body_type,fuel_type,transmission,status,created_at,updated_at,correction_reason,completeness_score,quality_json FROM listings WHERE seller_id=? AND status!='deleted' ORDER BY created_at DESC`).all(ownerId).map(x=>{const views=db.prepare(`SELECT COUNT(*) AS total, SUM(CASE WHEN view_date>=date('now','-7 days') THEN 1 ELSE 0 END) AS last_7_days, SUM(CASE WHEN view_date>=date('now','-30 days') THEN 1 ELSE 0 END) AS last_30_days FROM listing_views WHERE listing_id=?`).get(x.id);const inquiries=db.prepare(`SELECT COUNT(*) AS total, SUM(CASE WHEN created_at>=datetime('now','-7 days') THEN 1 ELSE 0 END) AS last_7_days, SUM(CASE WHEN created_at>=datetime('now','-30 days') THEN 1 ELSE 0 END) AS last_30_days FROM inquiries WHERE listing_id=?`).get(x.id);return {...x,days_since_created:Math.max(0,Math.floor((Date.now()-Date.parse(x.created_at))/86400000)||0),disclosure:db.prepare('SELECT accident_history,service_history,test_until,known_faults,declared_at FROM listing_disclosures WHERE listing_id=?').get(x.id)||{accident_history:'unknown',service_history:'unknown',test_until:'',known_faults:''},images:imagesFor(x.id),review_history:db.prepare('SELECT decision,reason,created_at FROM listing_review_history WHERE listing_id=? ORDER BY created_at DESC LIMIT 10').all(x.id),analytics:{views:{total:views.total||0,last_7_days:views.last_7_days||0,last_30_days:views.last_30_days||0},inquiries:{total:inquiries.total||0,last_7_days:inquiries.last_7_days||0,last_30_days:inquiries.last_30_days||0}}};});
  const statusCounts=Object.fromEntries(db.prepare(`SELECT status,COUNT(*) AS count FROM listings WHERE seller_id=? AND status!='deleted' GROUP BY status`).all(ownerId).map(x=>[x.status,x.count]));
  const totalAskingValue=items.filter(x=>x.status==='published'||x.status==='pending_review'||x.status==='needs_changes').reduce((sum,x)=>sum+x.price,0);
  const analytics=db.prepare(`SELECT (SELECT COUNT(*) FROM listing_views v JOIN listings l ON l.id=v.listing_id WHERE l.seller_id=?) AS views_total,(SELECT COUNT(*) FROM listing_views v JOIN listings l ON l.id=v.listing_id WHERE l.seller_id=? AND v.view_date>=date('now','-7 days')) AS views_7_days,(SELECT COUNT(*) FROM listing_views v JOIN listings l ON l.id=v.listing_id WHERE l.seller_id=? AND v.view_date>=date('now','-30 days')) AS views_30_days,(SELECT COUNT(*) FROM inquiries i JOIN listings l ON l.id=i.listing_id WHERE l.seller_id=?) AS inquiries_total,(SELECT COUNT(*) FROM inquiries i JOIN listings l ON l.id=i.listing_id WHERE l.seller_id=? AND i.created_at>=datetime('now','-7 days')) AS inquiries_7_days,(SELECT COUNT(*) FROM inquiries i JOIN listings l ON l.id=i.listing_id WHERE l.seller_id=? AND i.created_at>=datetime('now','-30 days')) AS inquiries_30_days`).get(ownerId,ownerId,ownerId,ownerId,ownerId,ownerId);
  analytics.inquiry_rate_percent=analytics.views_total?Math.round(analytics.inquiries_total/analytics.views_total*1000)/10:0;
  const activeItems=items.filter(x=>x.status==='published'),olderThan30=activeItems.filter(x=>x.days_since_created>=30),olderWithoutRecentInquiries=olderThan30.filter(x=>(x.analytics?.inquiries?.last_30_days||0)===0);
  return json(res,200,{...usage,stats:{total:items.length,published:statusCounts.published||0,pending_review:statusCounts.pending_review||0,rejected:statusCounts.rejected||0,needs_changes:statusCounts.needs_changes||0,paused:statusCounts.paused||0,sold:statusCounts.sold||0,other:items.length-(statusCounts.published||0)-(statusCounts.pending_review||0)-(statusCounts.rejected||0)-(statusCounts.needs_changes||0)-(statusCounts.paused||0)-(statusCounts.sold||0),total_asking_value:totalAskingValue},stock_metrics:{active_30_plus_days:olderThan30.length,active_30_plus_no_inquiries:olderWithoutRecentInquiries.length},analytics,items});
 }
 if(req.method==='POST'&&url.pathname==='/api/me/listings/bulk-price'){
  if(!me)return json(res,401,{error:'login_required'});const tm=teamOwnerForUser(me.id),role=tm?.role||'owner',ownerId=tm?.owner_id||me.id;if(!['owner','admin'].includes(role))return json(res,403,{error:'team_bulk_restricted'});
  const x=await body(req),rawIds=x.ids,ids=Array.isArray(rawIds)?[...new Set(rawIds.filter(v=>typeof v==='string'&&v.length>0&&v.length<=80))]:[],mode=String(x.mode||''),amount=Number(x.amount);
  if(!Array.isArray(rawIds)||!rawIds.length||rawIds.length>50||rawIds.some(v=>typeof v!=='string'||!v.length||v.length>80)||!ids.length||!['set','discount'].includes(mode)||!Number.isFinite(amount)||!Number.isInteger(amount)||amount<1||amount>(mode==='set'?10000000:90))return json(res,400,{error:'invalid_bulk_price',message:'יש לבחור עד 50 מודעות ולהזין מחיר חדש או הפחתה באחוזים (1–90).'});
  const placeholders=ids.map(()=>'?').join(','),now=new Date().toISOString();let notified=0,changes=[];
  db.exec('BEGIN IMMEDIATE');try{
   const rows=db.prepare(`SELECT id,make,model,year,price,status FROM listings WHERE seller_id=? AND id IN (${placeholders})`).all(ownerId,...ids);
   if(rows.length!==ids.length){db.exec('ROLLBACK');return json(res,404,{error:'listing_not_found',message:'חלק מהמודעות אינן שייכות לחשבון. לא בוצע שינוי.'});}
   if(rows.some(row=>row.status!=='published')){db.exec('ROLLBACK');return json(res,409,{error:'listing_not_published',message:'עדכון מחיר קבוצתי זמין רק למודעות פעילות. לא בוצע שינוי.'});}
   changes=rows.map(row=>({...row,newPrice:mode==='set'?amount:Math.round(row.price*(1-amount/100))}));
   if(changes.some(row=>row.newPrice<1000||row.newPrice>10000000)){db.exec('ROLLBACK');return json(res,400,{error:'price_out_of_range',message:'אחד המחירים החדשים חורג מהטווח המותר (1,000–10,000,000 ₪). לא בוצע שינוי.'});}
   const update=db.prepare("UPDATE listings SET price=?,updated_at=? WHERE id=? AND seller_id=? AND status='published' AND price=?"),history=db.prepare('INSERT INTO listing_price_history(id,listing_id,old_price,new_price,recorded_at) VALUES(?,?,?,?,?)'),audit=db.prepare('INSERT INTO listing_activity(id,listing_id,owner_id,actor_id,action,old_value,new_value,created_at) VALUES(?,?,?,?,?,?,?,?)');
   for(const row of changes){const changed=update.run(row.newPrice,now,row.id,ownerId,row.price);if(changed.changes!==1)throw new Error('bulk_price_conflict');history.run(randomUUID(),row.id,row.price,row.newPrice,now);audit.run(randomUUID(),row.id,ownerId,me.id,'price',String(row.price),String(row.newPrice),now);if(row.newPrice<row.price)notified+=notifyFavoritePriceChange({...row,seller_id:ownerId},row.price,row.newPrice,now);}
   db.exec('COMMIT');return json(res,200,{ok:true,updated:changes.length,notified,changes:changes.map(row=>({id:row.id,old_price:row.price,new_price:row.newPrice})),message:`עודכנו המחירים של ${changes.length} מודעות. ${notified} התראות ירידת מחיר נשלחו לקונים ששמרו את הרכבים.`});
  }catch(error){try{db.exec('ROLLBACK')}catch{}throw error;}
 }
 if(req.method==='POST'&&url.pathname==='/api/me/listings/bulk-status'){
  if(!me)return json(res,401,{error:'login_required'});const tm=teamOwnerForUser(me.id),role=tm?.role||'owner',ownerId=tm?.owner_id||me.id;if(!['owner','admin'].includes(role))return json(res,403,{error:'team_bulk_restricted'});
  const x=await body(req),action=String(x.action||''),rawIds=x.ids,ids=Array.isArray(rawIds)?[...new Set(rawIds.filter(v=>typeof v==='string'&&v.length>0&&v.length<=80))]:[];
  if(!['pause','sold','resume'].includes(action)||!Array.isArray(rawIds)||!rawIds.length||rawIds.length>50||rawIds.some(v=>typeof v!=='string'||!v.length||v.length>80)||!ids.length)return json(res,400,{error:'invalid_bulk_request',message:'יש לבחור עד 50 מודעות ולבחור השהיה, החזרה לבדיקה או סימון כנמכרה.'});
  const from=action==='pause'?['published']:action==='resume'?['paused']:['published','paused'],placeholders=ids.map(()=>'?').join(','),now=new Date().toISOString();
  db.exec('BEGIN IMMEDIATE');try{
   const rows=db.prepare(`SELECT id,status,make,model,year FROM listings WHERE seller_id=? AND id IN (${placeholders})`).all(ownerId,...ids);
   if(rows.length!==ids.length){db.exec('ROLLBACK');return json(res,404,{error:'listing_not_found',message:'חלק מהמודעות אינן שייכות לחשבון או שאינן זמינות.'});}
   const invalid=rows.filter(row=>!from.includes(row.status));if(invalid.length){db.exec('ROLLBACK');return json(res,409,{error:'invalid_listing_transition',invalid:invalid.map(row=>({id:row.id,status:row.status})),message:'חלק מהמודעות אינן במצב שמאפשר את הפעולה. לא בוצע שינוי.'});}
   const target=action==='pause'?'paused':action==='resume'?'pending_review':'sold',update=db.prepare('UPDATE listings SET status=?,updated_at=? WHERE id=? AND seller_id=? AND status=?'),audit=db.prepare('INSERT INTO listing_activity(id,listing_id,owner_id,actor_id,action,old_value,new_value,created_at) VALUES(?,?,?,?,?,?,?,?)');
   for(const row of rows){const changed=update.run(target,now,row.id,ownerId,row.status);if(changed.changes!==1)throw new Error('bulk_status_conflict');audit.run(randomUUID(),row.id,ownerId,me.id,'status',row.status,target,now);if(action==='resume')db.prepare('INSERT INTO listing_review_history(id,listing_id,actor,decision,reason,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(),row.id,'seller','resubmitted','המוכר ביקש להחזיר את המודעה לבדיקה מחדש; נדרשת בדיקה לפני פרסום',now);}
   if(action==='sold'){const buyers=db.prepare('SELECT user_id FROM favorites WHERE listing_id=? AND user_id!=?'),add=db.prepare("INSERT INTO notifications(id,user_id,listing_id,type,title,message,created_at) VALUES(?,?,?,'listing_update','עדכון לגבי רכב ששמרת',?,?)");for(const row of rows)for(const buyer of buyers.all(row.id,ownerId))if(notificationEnabled(buyer.user_id,'listing_updates'))add.run(randomUUID(),buyer.user_id,row.id,`${row.make} ${row.model} ${row.year} סומן כנמכר על ידי המוכר.`,now);}
   db.exec('COMMIT');return json(res,200,{ok:true,updated:rows.length,status:target,message:action==='resume'?`${rows.length} מודעות נשלחו לבדיקה מחדש.`:`עודכנו ${rows.length} מודעות בהצלחה.`});
  }catch(error){try{db.exec('ROLLBACK')}catch{}throw error;}
 }
 const ownListingStatus=url.pathname.match(/^\/api\/me\/listings\/([\w-]+)\/status$/);if(ownListingStatus&&req.method==='PATCH'){
  if(!me)return json(res,401,{error:'login_required'});const tm=teamOwnerForUser(me.id),role=tm?.role||'owner',ownerId=tm?.owner_id||me.id;if(!['owner','admin'].includes(role))return json(res,403,{error:'team_listing_restricted'});const x=await body(req),action=String(x.action||'');const allowed={pause:{from:['published'],to:'paused'},resume:{from:['paused'],to:'pending_review'},sold:{from:['published','paused'],to:'sold'},reopen:{from:['sold'],to:'pending_review'}};const transition=allowed[action];if(!transition)return json(res,400,{error:'invalid_listing_action'});
  const now=new Date().toISOString();db.exec('BEGIN IMMEDIATE');try{
   const listing=db.prepare('SELECT id,status,make,model,year FROM listings WHERE id=? AND seller_id=?').get(ownListingStatus[1],ownerId);if(!listing){db.exec('ROLLBACK');return json(res,404,{error:'listing_not_found'});}if(!transition.from.includes(listing.status)){db.exec('ROLLBACK');return json(res,409,{error:'invalid_listing_transition',status:listing.status});}
   const changed=db.prepare('UPDATE listings SET status=?,updated_at=? WHERE id=? AND seller_id=? AND status=?').run(transition.to,now,listing.id,ownerId,listing.status);if(changed.changes!==1)throw new Error('listing_status_conflict');
   db.prepare('INSERT INTO listing_activity(id,listing_id,owner_id,actor_id,action,old_value,new_value,created_at) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),listing.id,ownerId,me.id,'status',listing.status,transition.to,now);
   if(['pause','sold'].includes(action)){const buyers=db.prepare('SELECT user_id FROM favorites WHERE listing_id=? AND user_id!=?').all(listing.id,ownerId);const add=db.prepare("INSERT INTO notifications(id,user_id,listing_id,type,title,message,created_at) VALUES(?,?,?,'listing_update',?,?,?)");for(const buyer of buyers){if(!notificationEnabled(buyer.user_id,'listing_updates'))continue;add.run(randomUUID(),buyer.user_id,listing.id,action==='sold'?'עדכון לגבי רכב ששמרת':'המודעה ששמרת הושהתה',action==='sold'?`${listing.make} ${listing.model} ${listing.year} סומן כנמכר על ידי המוכר.`:`המודעה של ${listing.make} ${listing.model} ${listing.year} הושהתה זמנית על ידי המוכר.`,now);}}
   if(action==='resume'||action==='reopen')db.prepare('INSERT INTO listing_review_history(id,listing_id,actor,decision,reason,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(),listing.id,'seller',action==='resume'?'resubmitted':'reopened','המוכר ביקש להחזיר את המודעה לפרסום; נדרשת בדיקה מחדש',now);
   db.exec('COMMIT');return json(res,200,{ok:true,status:transition.to,usage:sellerUsage(ownerId),message:transition.to==='pending_review'?'המודעה נשלחה לבדיקה מחדש':'סטטוס המודעה עודכן'});
  }catch(error){try{db.exec('ROLLBACK')}catch{}throw error;}
 }
 const ownListing=url.pathname.match(/^\/api\/me\/listings\/([\w-]+)$/);
 if(ownListing&&req.method==='PUT'){
  if(!me)return json(res,401,{error:'login_required'});const tm=teamOwnerForUser(me.id),role=tm?.role||'owner',ownerId=tm?.owner_id||me.id;if(!['owner','admin'].includes(role))return json(res,403,{error:'team_listing_restricted'});const x=await body(req);if(!validListing(x))return json(res,400,{error:'invalid_listing'});
  const existing=db.prepare('SELECT id,status,price FROM listings WHERE id=? AND seller_id=?').get(ownListing[1],ownerId);if(!existing||existing.status==='deleted'||existing.status==='rejected')return json(res,404,{error:'listing_not_editable'});
  let disclosureInput;try{disclosureInput=normalizeDisclosure(x.disclosure||x);}catch{return json(res,400,{error:'invalid_disclosure_date'});}
  const now=new Date().toISOString(),quality=assessListing(x,ownListing[1]),reviewSignals=quality.consistency;
  db.exec('BEGIN IMMEDIATE');
  try{
   const existing=db.prepare('SELECT id,status,price FROM listings WHERE id=? AND seller_id=?').get(ownListing[1],ownerId);
   if(!existing||existing.status==='deleted'||existing.status==='rejected'){db.exec('ROLLBACK');return json(res,404,{error:'listing_not_editable'});}
   const updated=db.prepare(`UPDATE listings SET make=?,model=?,year=?,price=?,mileage=?,owners=?,city=?,description=?,phone=?,body_type=?,fuel_type=?,transmission=?,status='pending_review',correction_reason='',updated_at=?,quality_json=?,completeness_score=?,review_signals_json=? WHERE id=? AND seller_id=? AND status=?`).run(x.make.trim(),x.model.trim(),+x.year,+x.price,+x.mileage,+x.owners,x.city.trim(),x.description.trim(),x.phone.trim(),vehicleAttribute(x.body_type,vehicleAttributeOptions.body_type),vehicleAttribute(x.fuel_type,vehicleAttributeOptions.fuel_type),vehicleAttribute(x.transmission,vehicleAttributeOptions.transmission),now,JSON.stringify(quality),quality.completenessScore,JSON.stringify(reviewSignals),ownListing[1],ownerId,existing.status);
   if(!updated.changes){db.exec('ROLLBACK');return json(res,409,{error:'listing_changed'});}
   const disclosure=saveDisclosure(ownListing[1],disclosureInput);
   db.prepare('INSERT INTO listing_activity(id,listing_id,owner_id,actor_id,action,old_value,new_value,created_at) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),ownListing[1],ownerId,me.id,'listing_edited',existing.status,'pending_review',now);
   if(existing.price!==Number(x.price))db.prepare('INSERT INTO listing_activity(id,listing_id,owner_id,actor_id,action,old_value,new_value,created_at) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),ownListing[1],ownerId,me.id,'price',String(existing.price),String(x.price),now);
   db.prepare('INSERT INTO listing_review_history(id,listing_id,actor,decision,reason,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(),ownListing[1],'seller','resubmitted','המוכר שלח עדכון לבדיקה מחדש',now);
   if(existing.status==='published'){const buyers=db.prepare('SELECT user_id FROM favorites WHERE listing_id=? AND user_id!=?').all(ownListing[1],ownerId),add=db.prepare("INSERT INTO notifications(id,user_id,listing_id,type,title,message,created_at) VALUES(?,?,?,'listing_update',?,?,?)");for(const buyer of buyers)if(notificationEnabled(buyer.user_id,'listing_updates'))add.run(randomUUID(),buyer.user_id,ownListing[1],'עדכון לגבי רכב ששמרת',`${x.make.trim()} ${x.model.trim()} ${Number(x.year)}: המוכר עדכן את פרטי המודעה ושלח אותה לבדיקה מחדש. המודעה אינה זמינה עד לסיום הבדיקה.`,now);}
   db.exec('COMMIT');
   return json(res,200,{ok:true,status:'pending_review',quality,disclosure,message:'העדכון נשלח לבדיקה מחדש'});
  }catch(error){try{db.exec('ROLLBACK')}catch{}throw error;}
 }
 if(ownListing&&req.method==='DELETE'){
  if(!me)return json(res,401,{error:'login_required'});
  const tm=teamOwnerForUser(me.id),role=tm?.role||'owner',ownerId=tm?.owner_id||me.id;
  if(!['owner','admin'].includes(role))return json(res,403,{error:'team_listing_restricted'});
  const now=new Date().toISOString();let imgs=[];
  db.exec('BEGIN IMMEDIATE');
  try{
   const existing=db.prepare('SELECT status FROM listings WHERE id=? AND seller_id=?').get(ownListing[1],ownerId);
   if(!existing||existing.status==='deleted'){db.exec('ROLLBACK');return json(res,404,{error:'listing_not_found'});}
   const changed=db.prepare(`UPDATE listings SET status='deleted',deleted_at=?,updated_at=? WHERE id=? AND seller_id=? AND status=?`).run(now,now,ownListing[1],ownerId,existing.status);
   if(!changed.changes){db.exec('ROLLBACK');return json(res,404,{error:'listing_not_found'});}
   db.prepare('INSERT INTO listing_activity(id,listing_id,owner_id,actor_id,action,old_value,new_value,created_at) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),ownListing[1],ownerId,me.id,'deleted',existing.status,'deleted',now);
   imgs=db.prepare('SELECT id,ext FROM listing_images WHERE listing_id=?').all(ownListing[1]);
   db.prepare('DELETE FROM listing_images WHERE listing_id=?').run(ownListing[1]);
   db.exec('COMMIT');
  }catch(error){try{db.exec('ROLLBACK')}catch{}throw error;}
  for(const im of imgs){try{await unlink(resolve(uploadRoot,im.id+im.ext));}catch{}}
  return json(res,200,{ok:true});
 }
 if(req.method==='GET'&&url.pathname==='/api/me/saved-searches'){
  if(!me)return json(res,401,{error:'login_required'});return json(res,200,{items:db.prepare('SELECT id,name,filters_json,alert_enabled,created_at,updated_at FROM saved_searches WHERE user_id=? ORDER BY updated_at DESC').all(me.id).map(x=>({...x,filters:JSON.parse(x.filters_json)}))});
 }
 if(req.method==='POST'&&url.pathname==='/api/me/saved-searches'){
  if(!me)return json(res,401,{error:'login_required'});const x=await body(req),name=String(x.name||'').trim(),allowed=['q','make','city','minPrice','maxPrice','minYear','maxYear','minMileage','maxMileage','maxOwners','sellerType','bodyType','fuelType','transmission','withPhotos'];if(name.length<2||name.length>50||!x.filters||typeof x.filters!=='object'||Array.isArray(x.filters)||Object.keys(x.filters).some(k=>!allowed.includes(k)))return json(res,400,{error:'invalid_saved_search'});const filters={},numeric={minPrice:[0,50000000],maxPrice:[0,50000000],minYear:[1980,new Date().getFullYear()+1],maxYear:[1980,new Date().getFullYear()+1],minMileage:[0,2000000],maxMileage:[0,2000000],maxOwners:[0,100]},textKeys=['q','make','city'];for(const key of allowed){const value=x.filters[key];if(value===undefined||value===null||String(value).trim()==='')continue;const str=String(value).trim();if(textKeys.includes(key)){if(str.length>(key==='q'?120:80)||/[<>\u0000-\u001f]/.test(str))return json(res,400,{error:'invalid_filter',field:key});filters[key]=str;}else if(numeric[key]){if(!/^\d{1,8}$/.test(str)||Number(str)<numeric[key][0]||Number(str)>numeric[key][1])return json(res,400,{error:'invalid_filter',field:key});filters[key]=str;}else if(key==='sellerType'){if(!['private','business'].includes(str))return json(res,400,{error:'invalid_filter',field:key});filters[key]=str;}else if(key==='fuelType'){if(!vehicleAttributeOptions.fuel_type.includes(str))return json(res,400,{error:'invalid_filter',field:key});filters[key]=str;}else if(key==='bodyType'){if(!vehicleAttributeOptions.body_type.includes(str))return json(res,400,{error:'invalid_filter',field:key});filters[key]=str;}else if(key==='transmission'){if(!vehicleAttributeOptions.transmission.includes(str))return json(res,400,{error:'invalid_filter',field:key});filters[key]=str;}else if(key==='withPhotos'){if(str!=='1')return json(res,400,{error:'invalid_filter',field:key});filters[key]='1';}}if(filters.minPrice&&filters.maxPrice&&Number(filters.minPrice)>Number(filters.maxPrice)||filters.minYear&&filters.maxYear&&Number(filters.minYear)>Number(filters.maxYear)||filters.minMileage&&filters.maxMileage&&Number(filters.minMileage)>Number(filters.maxMileage))return json(res,400,{error:'invalid_filter_range'});if(!Object.keys(filters).length)return json(res,400,{error:'empty_filters'});const id=randomUUID(),now=new Date().toISOString();db.exec('BEGIN IMMEDIATE');try{const count=db.prepare('SELECT COUNT(*) AS n FROM saved_searches WHERE user_id=?').get(me.id).n;if(count>=20){db.exec('ROLLBACK');return json(res,409,{error:'saved_search_limit',message:'אפשר לשמור עד 20 חיפושים בחשבון.'});}db.prepare('INSERT INTO saved_searches(id,user_id,name,filters_json,alert_enabled,created_at,updated_at) VALUES(?,?,?,?,1,?,?)').run(id,me.id,name,JSON.stringify(filters),now,now);db.exec('COMMIT');return json(res,201,{ok:true,id,name,filters});}catch(error){try{db.exec('ROLLBACK')}catch{}throw error;}
 }
 const savedSearchUpdate=url.pathname.match(/^\/api\/me\/saved-searches\/([\w-]+)$/);if(savedSearchUpdate&&req.method==='PATCH'){
  if(!me)return json(res,401,{error:'login_required'});const x=await body(req),allowed=['q','make','city','minPrice','maxPrice','minYear','maxYear','minMileage','maxMileage','maxOwners','sellerType','bodyType','fuelType','transmission','withPhotos'];if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).some(k=>!['alert_enabled','name','filters'].includes(k))||(!Object.hasOwn(x,'alert_enabled')&&!Object.hasOwn(x,'name')&&!Object.hasOwn(x,'filters')))return json(res,400,{error:'invalid_saved_search_update'});if(Object.hasOwn(x,'alert_enabled')&&typeof x.alert_enabled!=='boolean')return json(res,400,{error:'invalid_alert_setting'});let name;if(Object.hasOwn(x,'name')){if(typeof x.name!=='string')return json(res,400,{error:'invalid_saved_search_name'});name=x.name.trim();if(name.length<2||name.length>50||/[<>\u0000-\u001f\u007f]/.test(name))return json(res,400,{error:'invalid_saved_search_name'});}let filtersJson;if(Object.hasOwn(x,'filters')){if(!x.filters||typeof x.filters!=='object'||Array.isArray(x.filters)||Object.keys(x.filters).some(k=>!allowed.includes(k)))return json(res,400,{error:'invalid_saved_search_filters'});const filters={},numeric={minPrice:[0,50000000],maxPrice:[0,50000000],minYear:[1980,new Date().getFullYear()+1],maxYear:[1980,new Date().getFullYear()+1],minMileage:[0,2000000],maxMileage:[0,2000000],maxOwners:[0,100]},textKeys=['q','make','city'];for(const key of allowed){const value=x.filters[key];if(value===undefined||value===null||String(value).trim()==='')continue;const str=String(value).trim();if(textKeys.includes(key)){if(str.length>(key==='q'?120:80)||/[<>\u0000-\u001f]/.test(str))return json(res,400,{error:'invalid_filter',field:key});filters[key]=str;}else if(numeric[key]){if(!/^\d{1,8}$/.test(str)||Number(str)<numeric[key][0]||Number(str)>numeric[key][1])return json(res,400,{error:'invalid_filter',field:key});filters[key]=str;}else if(key==='sellerType'){if(!['private','business'].includes(str))return json(res,400,{error:'invalid_filter',field:key});filters[key]=str;}else if(key==='fuelType'){if(!vehicleAttributeOptions.fuel_type.includes(str))return json(res,400,{error:'invalid_filter',field:key});filters[key]=str;}else if(key==='bodyType'){if(!vehicleAttributeOptions.body_type.includes(str))return json(res,400,{error:'invalid_filter',field:key});filters[key]=str;}else if(key==='transmission'){if(!vehicleAttributeOptions.transmission.includes(str))return json(res,400,{error:'invalid_filter',field:key});filters[key]=str;}else if(key==='withPhotos'){if(str!=='1')return json(res,400,{error:'invalid_filter',field:key});filters[key]='1';}}if(filters.minPrice&&filters.maxPrice&&Number(filters.minPrice)>Number(filters.maxPrice)||filters.minYear&&filters.maxYear&&Number(filters.minYear)>Number(filters.maxYear)||filters.minMileage&&filters.maxMileage&&Number(filters.minMileage)>Number(filters.maxMileage))return json(res,400,{error:'invalid_filter_range'});if(!Object.keys(filters).length)return json(res,400,{error:'empty_filters'});filtersJson=JSON.stringify(filters);}const fields=[],values=[];if(name!==undefined){fields.push('name=?');values.push(name);}if(Object.hasOwn(x,'alert_enabled')){fields.push('alert_enabled=?');values.push(x.alert_enabled?1:0);}if(filtersJson!==undefined){fields.push('filters_json=?');values.push(filtersJson);}fields.push('updated_at=?');values.push(new Date().toISOString(),savedSearchUpdate[1],me.id);const result=db.prepare(`UPDATE saved_searches SET ${fields.join(',')} WHERE id=? AND user_id=?`).run(...values);if(!result.changes)return json(res,404,{error:'saved_search_not_found'});return json(res,200,{ok:true,...(name!==undefined?{name}:{}),...(Object.hasOwn(x,'alert_enabled')?{alert_enabled:x.alert_enabled}:{}),...(filtersJson!==undefined?{filters:JSON.parse(filtersJson)}:{})});
 }
 const savedSearch=url.pathname.match(/^\/api\/me\/saved-searches\/([\w-]+)$/);if(savedSearch&&req.method==='DELETE'){
  if(!me)return json(res,401,{error:'login_required'});const r=db.prepare('DELETE FROM saved_searches WHERE id=? AND user_id=?').run(savedSearch[1],me.id);return r.changes?json(res,200,{ok:true}):json(res,404,{error:'saved_search_not_found'});
 }
 if(req.method==='GET'&&url.pathname==='/api/me/favorites'){
  if(!me)return json(res,401,{error:'login_required'});return json(res,200,{items:db.prepare(`SELECT l.id,l.make,l.model,l.year,l.price,l.mileage,l.owners,l.city,l.description,l.status AS listing_status,f.note,f.buyer_status,f.updated_at AS favorite_updated_at,f.next_action_at,f.target_price FROM favorites f JOIN listings l ON l.id=f.listing_id WHERE f.user_id=? ORDER BY f.created_at DESC`).all(me.id)});
 }
 if(req.method==='POST'&&url.pathname==='/api/me/favorites'){
  if(!me)return json(res,401,{error:'login_required'});const x=await body(req),listing=db.prepare(`SELECT id,seller_id FROM listings WHERE id=? AND status='published'`).get(x.listing_id);if(!listing||listing.seller_id===me.id)return json(res,404,{error:'listing_not_found'});db.prepare(`INSERT OR IGNORE INTO favorites(user_id,listing_id,created_at) VALUES(?,?,?)`).run(me.id,listing.id,new Date().toISOString());return json(res,201,{ok:true});
 }
 const favoriteUpdate=url.pathname.match(/^\/api\/me\/favorites\/([\w-]+)$/);if(favoriteUpdate&&req.method==='PATCH'){
  if(!me)return json(res,401,{error:'login_required'});const x=await body(req),allowed=['saved','contacted','visited'];if(!x||Object.keys(x).some(k=>!['note','buyer_status','next_action_at','target_price'].includes(k))||(x.note!==undefined&&(typeof x.note!=='string'||x.note.length>1000))||(x.buyer_status!==undefined&&!['saved','contacted','visited','negotiating','purchased','passed'].includes(x.buyer_status))||(x.next_action_at!==undefined&&x.next_action_at!==null&&(!/^\d{4}-\d{2}-\d{2}$/.test(x.next_action_at)||!Number.isFinite(Date.parse(x.next_action_at+'T00:00:00Z'))||new Date(x.next_action_at+'T00:00:00Z').toISOString().slice(0,10)!==x.next_action_at))||(x.target_price!==undefined&&x.target_price!==null&&(!Number.isInteger(x.target_price)||x.target_price<1||x.target_price>10000000)))return json(res,400,{error:'invalid_favorite_update'});const current=db.prepare('SELECT note,buyer_status,next_action_at,target_price FROM favorites WHERE user_id=? AND listing_id=?').get(me.id,favoriteUpdate[1]);if(!current)return json(res,404,{error:'favorite_not_found'});const note=x.note??current.note,status=x.buyer_status??current.buyer_status,nextAction=x.next_action_at===undefined?current.next_action_at:x.next_action_at,targetPrice=x.target_price===undefined?current.target_price:x.target_price;db.prepare('UPDATE favorites SET note=?,buyer_status=?,next_action_at=?,target_price=?,updated_at=? WHERE user_id=? AND listing_id=?').run(note,status,nextAction,targetPrice,new Date().toISOString(),me.id,favoriteUpdate[1]);return json(res,200,{ok:true,note,buyer_status:status,next_action_at:nextAction,target_price:targetPrice});
 }
 const favorite=url.pathname.match(/^\/api\/me\/favorites\/([\w-]+)$/);if(favorite&&req.method==='DELETE'){
  if(!me)return json(res,401,{error:'login_required'});db.prepare('DELETE FROM favorites WHERE user_id=? AND listing_id=?').run(me.id,favorite[1]);return json(res,200,{ok:true});
 }
 if(req.method==='GET'&&url.pathname==='/api/me/notification-preferences'){
  if(!me)return json(res,401,{error:'login_required'});db.prepare('INSERT OR IGNORE INTO notification_preferences(user_id,updated_at) VALUES(?,?)').run(me.id,new Date().toISOString());const p=db.prepare('SELECT new_listings,price_drops,listing_updates,inquiries FROM notification_preferences WHERE user_id=?').get(me.id);return json(res,200,{preferences:Object.fromEntries(Object.entries(p).map(([k,v])=>[k,!!v]))});
 }
 if(req.method==='PATCH'&&url.pathname==='/api/me/notification-preferences'){
  if(!me)return json(res,401,{error:'login_required'});const x=await body(req),keys=['new_listings','price_drops','listing_updates','inquiries'];if(!x||Object.keys(x).some(k=>!keys.includes(k))||keys.some(k=>typeof x[k]!=='boolean'))return json(res,400,{error:'invalid_notification_preferences'});const now=new Date().toISOString();db.prepare('INSERT OR IGNORE INTO notification_preferences(user_id,updated_at) VALUES(?,?)').run(me.id,now);db.prepare('UPDATE notification_preferences SET new_listings=?,price_drops=?,listing_updates=?,inquiries=?,updated_at=? WHERE user_id=?').run(...keys.map(k=>x[k]?1:0),now,me.id);return json(res,200,{ok:true,preferences:x});
 }
 if(req.method==='GET'&&url.pathname==='/api/me/notifications'){
  if(!me)return json(res,401,{error:'login_required'});
  const rawLimit=url.searchParams.get('limit');let limit=rawLimit===null?100:Number(rawLimit);if(!Number.isInteger(limit)||limit<1||limit>100)return json(res,400,{error:'invalid_notification_limit'});
  let cursor=null;const rawCursor=url.searchParams.get('cursor');if(rawCursor){try{const decoded=JSON.parse(Buffer.from(rawCursor,'base64url').toString('utf8'));if(!decoded||typeof decoded.created_at!=='string'||typeof decoded.id!=='string'||decoded.id.length>100||!Number.isFinite(Date.parse(decoded.created_at))||new Date(decoded.created_at).toISOString()!==decoded.created_at)throw Error('bad_cursor');cursor=decoded;}catch{return json(res,400,{error:'invalid_notification_cursor'});}}
  const query=`SELECT n.id,n.listing_id,n.type,n.title,n.message,n.old_price,n.new_price,n.read_at,n.created_at,l.status AS listing_status FROM notifications n LEFT JOIN listings l ON l.id=n.listing_id WHERE n.user_id=? ${cursor?'AND (n.created_at<? OR (n.created_at=? AND n.id<?))':''} ORDER BY n.created_at DESC,n.id DESC LIMIT ?`;
  const params=cursor?[me.id,cursor.created_at,cursor.created_at,cursor.id,limit+1]:[me.id,limit+1];const rows=db.prepare(query).all(...params);const hasMore=rows.length>limit;const items=rows.slice(0,limit);const last=items.at(-1);const nextCursor=hasMore&&last?Buffer.from(JSON.stringify({created_at:last.created_at,id:last.id})).toString('base64url'):null;const unread=db.prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND read_at IS NULL').get(me.id).n;return json(res,200,{items,unread,has_more:hasMore,next_cursor:nextCursor});
 }
 const notificationDelete=url.pathname.match(/^\/api\/me\/notifications\/([\w-]+)$/);if(notificationDelete&&req.method==='DELETE'){if(!me)return json(res,401,{error:'login_required'});const r=db.prepare('DELETE FROM notifications WHERE id=? AND user_id=?').run(notificationDelete[1],me.id);return json(res,200,{ok:true,deleted:r.changes});}
 if(req.method==='DELETE'&&url.pathname==='/api/me/notifications/read'){if(!me)return json(res,401,{error:'login_required'});const r=db.prepare('DELETE FROM notifications WHERE user_id=? AND read_at IS NOT NULL').run(me.id);return json(res,200,{ok:true,deleted:r.changes});}
 const notification=url.pathname.match(/^\/api\/me\/notifications\/([\w-]+)\/read$/);if(notification&&req.method==='POST'){
  if(!me)return json(res,401,{error:'login_required'});const r=db.prepare('UPDATE notifications SET read_at=? WHERE id=? AND user_id=? AND read_at IS NULL').run(new Date().toISOString(),notification[1],me.id);return json(res,200,{ok:true,updated:r.changes});
 }
 if(req.method==='POST'&&url.pathname==='/api/me/notifications/read-all'){
  if(!me)return json(res,401,{error:'login_required'});const r=db.prepare('UPDATE notifications SET read_at=? WHERE user_id=? AND read_at IS NULL').run(new Date().toISOString(),me.id);return json(res,200,{ok:true,updated:r.changes});
 }
 if(req.method==='GET'&&url.pathname==='/api/me/sent-inquiries'){
  if(!me)return json(res,401,{error:'login_required'});
  const items=db.prepare(`SELECT i.id,i.listing_id,i.message,i.created_at,i.seller_status,i.buyer_update,l.make,l.model,l.year,l.price,l.city,l.status AS listing_status FROM inquiries i JOIN listings l ON l.id=i.listing_id WHERE i.buyer_id=? ORDER BY i.created_at DESC LIMIT 200`).all(me.id);
  const counts={new:0,contacted:0,closed:0,unavailable:0};
  for(const item of items){counts[item.seller_status]=(counts[item.seller_status]||0)+1;if(item.listing_status!=='published')counts.unavailable++;}
  return json(res,200,{items,counts});
 }
 if(req.method==='GET'&&url.pathname==='/api/me/work-queue'){
  if(!me)return json(res,401,{error:'login_required'});
  const today=new Date().toISOString().slice(0,10),tm=teamOwnerForUser(me.id),role=tm?.role||'owner',ownerId=tm?.owner_id||me.id;
  const assignedOnly=role==='sales'?'AND EXISTS (SELECT 1 FROM inquiry_assignments a WHERE a.inquiry_id=i.id AND a.owner_id=? AND a.assignee_id=?)':'';const inquiryArgs=role==='sales'?[ownerId,ownerId,me.id,today]:[ownerId,today];
  const inquiryRows=db.prepare(`SELECT i.id,i.listing_id,i.created_at,i.seller_status,i.seller_priority,i.follow_up_at,l.make,l.model,l.year FROM inquiries i JOIN listings l ON l.id=i.listing_id WHERE l.seller_id=? AND i.seller_status!='closed' ${assignedOnly} ORDER BY CASE WHEN i.follow_up_at IS NOT NULL AND i.follow_up_at<=? THEN 0 WHEN i.seller_status='new' THEN 1 WHEN i.seller_priority='high' THEN 2 ELSE 3 END,i.created_at ASC LIMIT 200`).all(...inquiryArgs);
  const listingRows=role==='owner'?db.prepare(`SELECT id,make,model,year,status,updated_at,correction_reason FROM listings WHERE seller_id=? AND status IN ('needs_changes','pending_review') ORDER BY CASE status WHEN 'needs_changes' THEN 0 ELSE 1 END,updated_at DESC LIMIT 100`).all(ownerId):[];
  const summary={new_inquiries:0,overdue_followups:0,due_today:0,high_priority:0,needs_changes:0,pending_review:0};
  const items=[];
  for(const row of inquiryRows){
   const overdue=!!row.follow_up_at&&row.follow_up_at<today, dueToday=row.follow_up_at===today;
   if(row.seller_status==='new')summary.new_inquiries++;
   if(overdue)summary.overdue_followups++;
   if(dueToday)summary.due_today++;
   if(row.seller_priority==='high')summary.high_priority++;
   if(row.seller_status==='new'||overdue||dueToday||row.seller_priority==='high')items.push({type:'inquiry',id:row.id,listing_id:row.listing_id,title:`${row.make} ${row.model} ${row.year}`,label:overdue?'תזכורת באיחור':dueToday?'תזכורת להיום':row.seller_status==='new'?'פנייה חדשה':'פנייה בעדיפות גבוהה',priority:overdue||row.seller_priority==='high'?'high':'normal',due_date:row.follow_up_at,created_at:row.created_at});
  }
  for(const row of listingRows){
   if(row.status==='needs_changes')summary.needs_changes++;else summary.pending_review++;
   if(row.status==='needs_changes')items.push({type:'listing',id:row.id,title:`${row.make} ${row.model} ${row.year}`,label:'נדרשים תיקונים במודעה',priority:'high',updated_at:row.updated_at,detail:row.correction_reason||''});
  }
  items.sort((a,b)=>{const rank={high:0,normal:1};return (rank[a.priority]??2)-(rank[b.priority]??2)||String(a.due_date||a.created_at||a.updated_at||'').localeCompare(String(b.due_date||b.created_at||b.updated_at||''));});
  return json(res,200,{today,summary,items:items.slice(0,40)});
 }
 const inquiryContactLog=url.pathname.match(/^\/api\/me\/inquiries\/([\w-]+)\/contact-log$/);
 if(inquiryContactLog&&req.method==='POST'){
  if(!me)return json(res,401,{error:'login_required'});
  const permission=inquiryPermission(inquiryContactLog[1],me.id);if(!permission)return json(res,404,{error:'inquiry_not_found'});const owned=db.prepare('SELECT id,seller_status FROM inquiries WHERE id=?').get(inquiryContactLog[1]);
  const x=await body(req),type=String(x.type||''),note=String(x.note||'').trim();
  if(!['call','whatsapp','meeting','other'].includes(type)||note.length>500)return json(res,400,{error:'invalid_contact_log'});
  const now=new Date().toISOString(),action=`contact_${type}`;
  db.exec('BEGIN IMMEDIATE');
  try{
   db.prepare('INSERT INTO inquiry_activity(id,inquiry_id,seller_id,action,old_value,new_value,created_at,actor_id) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),owned.id,permission.owner_id,action,'',note,now,me.id);
   if(owned.seller_status==='new'){
    db.prepare("UPDATE inquiries SET seller_status='contacted',seller_updated_at=? WHERE id=?").run(now,owned.id);
    db.prepare('INSERT INTO inquiry_activity(id,inquiry_id,seller_id,action,old_value,new_value,created_at,actor_id) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),owned.id,permission.owner_id,'status','new','contacted',now,me.id);
   }
   db.exec('COMMIT');
  }catch(error){db.exec('ROLLBACK');throw error;}
  return json(res,201,{ok:true,action,status:owned.seller_status==='new'?'contacted':owned.seller_status,created_at:now});
 }
 const inquiryActivity=url.pathname.match(/^\/api\/me\/inquiries\/([\w-]+)\/activity$/);
 if(inquiryActivity&&req.method==='GET'){
  if(!me)return json(res,401,{error:'login_required'});
  const owned=inquiryPermission(inquiryActivity[1],me.id);if(!owned)return json(res,404,{error:'inquiry_not_found'});
  const items=db.prepare("SELECT a.action,a.old_value,a.new_value,a.created_at,u.name AS actor_name,assignee.name AS assignee_name FROM inquiry_activity a LEFT JOIN users u ON u.id=a.actor_id LEFT JOIN users assignee ON assignee.id=a.new_value AND a.action='assigned_to' WHERE a.inquiry_id=? AND a.seller_id=? ORDER BY a.created_at DESC LIMIT 100").all(owned.id,owned.owner_id);
  return json(res,200,{items});
 }
 if(req.method==='GET'&&url.pathname==='/api/me/inquiries/metrics'){
  if(!me)return json(res,401,{error:'login_required'});const teamMembershipRow=teamOwnerForUser(me.id),teamRole=teamMembershipRow?.role||'owner',ownerId=teamMembershipRow?.owner_id||me.id;if(teamRole==='sales')return json(res,403,{error:'team_metrics_restricted'});
  const raw=url.searchParams.get('range')||'30';if(!['30','90','all'].includes(raw))return json(res,400,{error:'invalid_range'});
  const cutoff=raw==='all'?null:new Date(Date.now()-Number(raw)*86400000).toISOString();
  const filter=cutoff?'AND i.created_at>=?':'';const args=cutoff?[ownerId,cutoff]:[ownerId];
  const rows=db.prepare(`SELECT i.id,i.created_at,i.seller_status,i.follow_up_at,
    (SELECT MIN(a.created_at) FROM inquiry_activity a WHERE a.inquiry_id=i.id AND (a.action IN ('contact_call','contact_whatsapp','contact_meeting','contact_other') OR (a.action='status' AND a.old_value='new' AND a.new_value='contacted'))) AS first_response
    FROM inquiries i JOIN listings l ON l.id=i.listing_id WHERE l.seller_id=? ${filter}`).all(...args);
  const now=new Date(),today=now.toISOString().slice(0,10),total=rows.length,responded=rows.filter(x=>x.first_response),durations=responded.map(x=>Math.max(0,(Date.parse(x.first_response)-Date.parse(x.created_at))/60000)).filter(Number.isFinite),within24=durations.filter(x=>x<=1440).length;
  const due=rows.filter(x=>x.follow_up_at&&x.follow_up_at<=today&&x.seller_status!=='closed').length;
  const contactCount=db.prepare(`SELECT COUNT(*) AS n FROM inquiry_activity a JOIN inquiries i ON i.id=a.inquiry_id JOIN listings l ON l.id=i.listing_id WHERE l.seller_id=? ${cutoff?'AND i.created_at>=?':''} AND a.action LIKE 'contact_%'`).get(...args).n;
  const byListing=db.prepare(`SELECT l.id,l.make,l.model,l.year,COUNT(i.id) AS inquiries,SUM(CASE WHEN i.seller_status='closed' THEN 1 ELSE 0 END) AS closed FROM listings l LEFT JOIN inquiries i ON i.listing_id=l.id ${cutoff?'AND i.created_at>=?':''} WHERE l.seller_id=? GROUP BY l.id HAVING COUNT(i.id)>0 ORDER BY inquiries DESC,l.created_at DESC LIMIT 5`).all(...(cutoff?[cutoff,me.id]:[me.id]));
  const average=durations.length?Math.round(durations.reduce((a,b)=>a+b,0)/durations.length):null;
  return json(res,200,{range:raw,total,responded:responded.length,not_responded:total-responded.length,average_first_response_minutes:average,response_within_24h_percent:responded.length?Math.round(within24/responded.length*100):null,followups_due:due,contact_actions:contactCount,top_listings:byListing,notice:'זמן תגובה מחושב מהפנייה ועד לאירוע הטיפול הראשון שתועד במערכת. הוא אינו מודד שיחות או הודעות שלא תועדו.'});
 }
 const listingActivityRoute=url.pathname.match(/^\/api\/me\/team\/inventory\/([\w-]+)\/activity$/);if(listingActivityRoute&&req.method==='GET'){
  if(!me)return json(res,401,{error:'login_required'});const membership=teamOwnerForUser(me.id),ownerId=membership?.owner_id||me.id,role=membership?.role||'owner';if(!['owner','admin'].includes(role))return json(res,403,{error:'team_inventory_restricted'});const owned=db.prepare('SELECT id FROM listings WHERE id=? AND seller_id=?').get(listingActivityRoute[1],ownerId);if(!owned)return json(res,404,{error:'listing_not_found'});const items=db.prepare('SELECT a.action,a.old_value,a.new_value,a.created_at,u.name AS actor_name FROM listing_activity a LEFT JOIN users u ON u.id=a.actor_id WHERE a.listing_id=? AND a.owner_id=? ORDER BY a.created_at DESC LIMIT 100').all(owned.id,ownerId);return json(res,200,{items,notice:'היסטוריה זו כוללת פעולות שבוצעו ותועדו במערכת מאז הפעלת התיעוד; פעולות ישנות יותר עשויות שלא להופיע.'});
 }
 if(req.method==='GET'&&url.pathname==='/api/me/team/inventory'){
  if(!me)return json(res,401,{error:'login_required'});
  const membership=teamOwnerForUser(me.id),ownerId=membership?.owner_id||me.id,role=membership?.role||'owner';
  if(sellerPlanFor(ownerId).type!=='business'||!['owner','admin'].includes(role))return json(res,403,{error:'team_inventory_restricted'});
  const rows=db.prepare(`SELECT l.id,l.make,l.model,l.year,l.price,l.city,l.status,l.created_at,l.updated_at,
    (SELECT COUNT(*) FROM listing_views v WHERE v.listing_id=l.id) AS views,
    (SELECT COUNT(*) FROM inquiries i WHERE i.listing_id=l.id) AS inquiries,
    (SELECT COUNT(*) FROM inquiries i JOIN inquiry_assignments a ON a.inquiry_id=i.id AND a.owner_id=? WHERE i.listing_id=l.id) AS assigned_inquiries,
    (SELECT COUNT(*) FROM inquiries i JOIN inquiry_assignments a ON a.inquiry_id=i.id AND a.owner_id=? WHERE i.listing_id=l.id AND a.assignee_id IN (SELECT user_id FROM seller_team_members WHERE owner_id=?)) AS team_assigned_inquiries,
    (SELECT COUNT(*) FROM inquiries i WHERE i.listing_id=l.id AND i.seller_status!='closed') AS open_inquiries
    FROM listings l WHERE l.seller_id=? AND l.status!='deleted' ORDER BY CASE l.status WHEN 'needs_changes' THEN 0 WHEN 'pending_review' THEN 1 WHEN 'published' THEN 2 ELSE 3 END,l.created_at DESC`).all(ownerId,ownerId,ownerId,ownerId);
  const counts={total:rows.length,published:0,pending_review:0,needs_changes:0,paused:0,sold:0,other:0};for(const row of rows){if(Object.hasOwn(counts,row.status))counts[row.status]++;else counts.other++;}
  const summary={views:rows.reduce((n,x)=>n+x.views,0),inquiries:rows.reduce((n,x)=>n+x.inquiries,0),open_inquiries:rows.reduce((n,x)=>n+x.open_inquiries,0),team_assigned_inquiries:rows.reduce((n,x)=>n+x.team_assigned_inquiries,0),asking_value:rows.filter(x=>['published','pending_review','needs_changes'].includes(x.status)).reduce((n,x)=>n+x.price,0)};
  return json(res,200,{owner_id:ownerId,role,counts,summary,items:rows,notice:'הנתונים מסכמים מודעות ופניות השייכות לעסק. מחיר כולל הוא סכום מחירים מבוקשים, לא שווי מכירה.'});
 }
 if(url.pathname==='/api/me/team/inventory/tasks'&&req.method==='GET'){
  if(!me)return json(res,401,{error:'login_required'});const tm=teamOwnerForUser(me.id),ownerId=tm?.owner_id||me.id,role=tm?.role||'owner';if(sellerPlanFor(ownerId).type!=='business'||!['owner','admin'].includes(role))return json(res,403,{error:'team_inventory_restricted'});
  const items=db.prepare(`SELECT t.id,t.listing_id,t.title,t.description,t.status,t.due_date,t.created_at,t.completed_at,u.name AS assignee_name,l.make,l.model,l.year FROM seller_listing_tasks t JOIN listings l ON l.id=t.listing_id LEFT JOIN users u ON u.id=t.assigned_to WHERE t.owner_id=? ORDER BY CASE t.status WHEN 'open' THEN 0 ELSE 1 END, t.due_date IS NULL, t.due_date, t.created_at DESC LIMIT 300`).all(ownerId);return json(res,200,{items});
 }
 if(url.pathname==='/api/me/team/inventory/tasks'&&req.method==='POST'){
  if(!me)return json(res,401,{error:'login_required'});const tm=teamOwnerForUser(me.id),ownerId=tm?.owner_id||me.id,role=tm?.role||'owner';if(sellerPlanFor(ownerId).type!=='business'||!['owner','admin'].includes(role))return json(res,403,{error:'team_inventory_restricted'});
  const x=await body(req),listingId=String(x.listing_id||''),title=String(x.title||'').trim(),description=String(x.description||'').trim(),due=x.due_date||null,assignee=x.assigned_to||me.id;if(Object.keys(x).some(k=>!['listing_id','title','description','due_date','assigned_to'].includes(k))||!listingId||!title||title.length>120||description.length>500|| (due!==null&&(typeof due!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(due)||!Number.isFinite(Date.parse(due+'T00:00:00Z')))))return json(res,400,{error:'invalid_task'});
  const listing=db.prepare("SELECT id FROM listings WHERE id=? AND seller_id=? AND status!='deleted'").get(listingId,ownerId);if(!listing)return json(res,404,{error:'listing_not_found'});if(assignee!==ownerId&&!teamMembership(ownerId,assignee))return json(res,400,{error:'invalid_assignee'});
  const id=randomUUID(),now=new Date().toISOString();db.prepare('INSERT INTO seller_listing_tasks(id,owner_id,listing_id,created_by,assigned_to,title,description,due_date,created_at) VALUES(?,?,?,?,?,?,?,?,?)').run(id,ownerId,listingId,me.id,assignee,title,description,due,now);db.prepare('INSERT INTO listing_activity(id,listing_id,owner_id,actor_id,action,old_value,new_value,created_at) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),listingId,ownerId,me.id,'task_created','',title,now);return json(res,201,{ok:true,id,created_at:now});
 }
 const taskRoute=url.pathname.match(/^\/api\/me\/team\/inventory\/tasks\/([\w-]+)$/);if(taskRoute&&req.method==='PATCH'){
  if(!me)return json(res,401,{error:'login_required'});const tm=teamOwnerForUser(me.id),ownerId=tm?.owner_id||me.id,role=tm?.role||'owner';if(sellerPlanFor(ownerId).type!=='business'||!['owner','admin'].includes(role))return json(res,403,{error:'team_inventory_restricted'});const x=await body(req);if(Object.keys(x).length!==1||x.status!=='done')return json(res,400,{error:'invalid_task_update'});const task=db.prepare('SELECT id,listing_id,status FROM seller_listing_tasks WHERE id=? AND owner_id=?').get(taskRoute[1],ownerId);if(!task)return json(res,404,{error:'task_not_found'});if(task.status==='done')return json(res,200,{ok:true,status:'done'});const now=new Date().toISOString();db.prepare("UPDATE seller_listing_tasks SET status='done',completed_at=? WHERE id=? AND owner_id=?").run(now,task.id,ownerId);db.prepare('INSERT INTO listing_activity(id,listing_id,owner_id,actor_id,action,old_value,new_value,created_at) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),task.listing_id,ownerId,me.id,'task_completed','open','done',now);return json(res,200,{ok:true,status:'done',completed_at:now});
 }
 if(req.method==='GET'&&url.pathname==='/api/me/team/inventory/actions'){
  if(!me)return json(res,401,{error:'login_required'});
  const membership=teamOwnerForUser(me.id),ownerId=membership?.owner_id||me.id,role=membership?.role||'owner';
  if(sellerPlanFor(ownerId).type!=='business'||!['owner','admin'].includes(role))return json(res,403,{error:'team_inventory_restricted'});
  const rows=db.prepare(`SELECT l.id,l.make,l.model,l.year,l.city,l.status,l.created_at,COALESCE(l.updated_at,l.created_at) AS updated_at,
   (SELECT COUNT(*) FROM inquiries i WHERE i.listing_id=l.id AND i.created_at>=datetime('now','-30 days')) AS inquiries_30d,
   (SELECT COUNT(*) FROM listing_views v WHERE v.listing_id=l.id AND v.view_date>=date('now','-14 days')) AS views_14d,
   (SELECT MAX(i.created_at) FROM inquiries i WHERE i.listing_id=l.id) AS last_inquiry
   FROM listings l WHERE l.seller_id=? AND l.status!='deleted'`).all(ownerId);
  const now=Date.now(),actions=[];
  for(const x of rows){const age=Math.max(0,Math.floor((now-Date.parse(x.created_at))/86400000)||0),updatedAge=Math.max(0,Math.floor((now-Date.parse(x.updated_at))/86400000)||0);
   if(x.status==='needs_changes')actions.push({...x,priority:'high',code:'corrections',title:'נדרשים תיקונים למודעה',detail:'בדוק את הערות הבדיקה ועדכן את פרטי המודעה.'});
   else if(x.status==='pending_review'&&age>=3)actions.push({...x,priority:'medium',code:'review_wait',title:'המודעה ממתינה לבדיקה',detail:`המודעה נוצרה לפני ${age} ימים; בדוק אם נדרשת פעולה מצדך.`});
   else if(x.status==='published'&&age>=30&&Number(x.inquiries_30d)===0)actions.push({...x,priority:'medium',code:'stale_no_leads',title:'מודעה ותיקה ללא פניות חדשות',detail:`פורסמה לפני ${age} ימים ולא נרשמו פניות ב־30 הימים האחרונים. אפשר לבדוק תמונות, פרטים ומחיר מבוקש.`});
   else if(x.status==='published'&&updatedAge>=21&&Number(x.views_14d)===0)actions.push({...x,priority:'low',code:'low_exposure',title:'לא נרשמו צפיות לאחרונה',detail:'לא נרשמו צפיות ב־14 הימים האחרונים. בדוק אם המודעה עדיין עדכנית.'});
  }
  const rank={high:0,medium:1,low:2};actions.sort((a,b)=>rank[a.priority]-rank[b.priority]||Date.parse(a.created_at)-Date.parse(b.created_at));
  return json(res,200,{items:actions.slice(0,100),counts:{high:actions.filter(x=>x.priority==='high').length,medium:actions.filter(x=>x.priority==='medium').length,low:actions.filter(x=>x.priority==='low').length,total:actions.length},notice:'אלו הצעות תפעול המבוססות על גיל מודעה ואירועים שנרשמו במערכת בלבד. הן אינן קובעות את איכות הרכב או את מחירו.'});
 }
 if(req.method==='GET'&&url.pathname==='/api/me/inquiries'){
  if(!me)return json(res,401,{error:'login_required'});const membership=teamOwnerForUser(me.id),ownerId=membership?.owner_id||me.id,role=membership?.role||'owner';
  const visibility=role==='sales'?'AND a.assignee_id=?':'';const args=role==='sales'?[ownerId,me.id]:[ownerId];
  const items=db.prepare(`SELECT i.id,i.listing_id,i.name,i.phone,i.message,i.created_at,i.seller_status,i.seller_note,i.seller_updated_at,i.seller_priority,i.follow_up_at,i.buyer_update,l.make,l.model,l.year,a.assignee_id,au.name AS assignee_name FROM inquiries i JOIN listings l ON l.id=i.listing_id LEFT JOIN inquiry_assignments a ON a.inquiry_id=i.id LEFT JOIN users au ON au.id=a.assignee_id WHERE l.seller_id=? ${visibility} ORDER BY CASE WHEN i.follow_up_at IS NOT NULL AND i.follow_up_at<=date('now') AND i.seller_status!='closed' THEN 0 WHEN i.seller_status='new' THEN 1 WHEN i.seller_status='contacted' THEN 2 ELSE 3 END,CASE i.seller_priority WHEN 'high' THEN 0 WHEN 'low' THEN 2 ELSE 1 END,i.created_at DESC LIMIT 200`).all(...args);
  const counts={new:0,contacted:0,closed:0,overdue:0,high:0};for(const item of items){counts[item.seller_status]=(counts[item.seller_status]||0)+1;if(item.follow_up_at&&item.follow_up_at<=new Date().toISOString().slice(0,10)&&item.seller_status!=='closed')counts.overdue++;if(item.seller_priority==='high'&&item.seller_status!=='closed')counts.high++;}
  const members=['owner','admin'].includes(role)?db.prepare('SELECT m.user_id,m.role,u.name FROM seller_team_members m JOIN users u ON u.id=m.user_id WHERE m.owner_id=? ORDER BY u.name').all(ownerId):[];return json(res,200,{items,counts,role,owner_id:ownerId,members});
 }
 if(req.method==='GET'&&url.pathname==='/api/me/listings/export'){
  if(!me)return json(res,401,{error:'login_required'});
  const membership=teamOwnerForUser(me.id),role=membership?.role||'owner',ownerId=membership?.owner_id||me.id;
  if(!['owner','admin'].includes(role))return json(res,403,{error:'team_listing_export_restricted'});
  const rows=db.prepare(`SELECT l.id,l.make,l.model,l.year,l.price,l.mileage,l.owners,l.city,l.body_type,l.fuel_type,l.transmission,l.status,l.created_at,l.updated_at,l.completeness_score,(SELECT COUNT(*) FROM listing_views v WHERE v.listing_id=l.id) AS views,(SELECT COUNT(*) FROM inquiries i WHERE i.listing_id=l.id) AS inquiries,(SELECT d.accident_history FROM listing_disclosures d WHERE d.listing_id=l.id) AS accident_history,(SELECT d.service_history FROM listing_disclosures d WHERE d.listing_id=l.id) AS service_history,(SELECT d.test_until FROM listing_disclosures d WHERE d.listing_id=l.id) AS test_until FROM listings l WHERE l.seller_id=? AND l.status!='deleted' ORDER BY l.created_at DESC LIMIT 2000`).all(ownerId);
  const cell=v=>{let x=String(v??'').replace(/[\r\n]+/g,' ');if(/^[\s\u0000-\u001f]*[=+@\-]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"';};
  const status={published:'פורסמה',pending_review:'ממתינה לבדיקה',needs_changes:'נדרשים תיקונים',paused:'מושהית',sold:'נמכרה',rejected:'נדחתה'};
  const headers=['מספר מודעה','יצרן','דגם','שנתון','מחיר מבוקש','קילומטראז׳','בעלים קודמים','יישוב','סוג מרכב','סוג הנעה','תיבת הילוכים','סטטוס','תאריך יצירה','עדכון אחרון','צפיות','פניות','שלמות פרטים','הצהרת תאונות','היסטוריית טיפולים','טסט עד'];
  const lines=[headers,...rows.map(x=>[x.id,x.make,x.model,x.year,x.price,x.mileage,x.owners,x.city,x.body_type,x.fuel_type,x.transmission,status[x.status]||x.status,x.created_at,x.updated_at,x.views,x.inquiries,x.completeness_score,x.accident_history,x.service_history,x.test_until])].map(row=>row.map(cell).join(','));
  res.writeHead(200,{'content-type':'text/csv; charset=utf-8','content-disposition':'attachment; filename="automarket-inventory.csv"','cache-control':'no-store','x-content-type-options':'nosniff'});return res.end('\uFEFF'+lines.join('\r\n'));
 }
 if(req.method==='GET'&&url.pathname==='/api/me/inquiries/export'){
  if(!me)return json(res,401,{error:'login_required'});const tm=teamOwnerForUser(me.id),role=tm?.role||'owner',ownerId=tm?.owner_id||me.id;if(role==='sales')return json(res,403,{error:'team_export_restricted'});const rows=db.prepare(`SELECT i.name,i.phone,i.message,i.created_at,i.seller_status,i.seller_note,i.seller_priority,i.follow_up_at,i.buyer_update,l.make,l.model,l.year FROM inquiries i JOIN listings l ON l.id=i.listing_id WHERE l.seller_id=? ORDER BY i.created_at DESC LIMIT 2000`).all(ownerId);const cell=v=>{let x=String(v??'').replace(/[\r\n]+/g,' ');if(/^[\s\u0000-\u001f]*[=+@\-]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"';};const headers=['שם הפונה','טלפון','הודעה','תאריך פנייה','סטטוס','הערה פרטית','עדיפות','תאריך חזרה','רכב'];const lines=[headers,...rows.map(x=>[x.name,x.phone,x.message,x.created_at,({new:'חדשה',contacted:'נוצר קשר',closed:'נסגרה'})[x.seller_status],x.seller_note,({high:'גבוהה',normal:'רגילה',low:'נמוכה'})[x.seller_priority]||'רגילה',x.follow_up_at,`${x.make} ${x.model} ${x.year}`])].map(row=>row.map(cell).join(','));res.writeHead(200,{'content-type':'text/csv; charset=utf-8','content-disposition':'attachment; filename="automarket-inquiries.csv"','cache-control':'no-store','x-content-type-options':'nosniff'});return res.end('\uFEFF'+lines.join('\r\n'));
 }
 if(req.method==='POST'&&url.pathname==='/api/me/inquiries/bulk-assign'){
  if(!me)return json(res,401,{error:'login_required'});const tm=teamOwnerForUser(me.id),role=tm?.role||'owner',ownerId=tm?.owner_id||me.id;if(!['owner','admin'].includes(role))return json(res,403,{error:'team_bulk_restricted'});
  const x=await body(req),ids=Array.isArray(x.ids)?[...new Set(x.ids.filter(v=>typeof v==='string'&&v.length>0&&v.length<=80))]:[],assigneeId=x.assignee_id===null||x.assignee_id===''?null:String(x.assignee_id||'');
  if(!ids.length||ids.length>50||Object.keys(x).some(k=>!['ids','assignee_id'].includes(k))||(!assigneeId&&x.assignee_id!==null&&x.assignee_id!==''))return json(res,400,{error:'invalid_bulk_assignment',message:'יש לבחור עד 50 פניות ואיש צוות תקין או להסיר שיוך.'});
  if(assigneeId){const member=teamMembership(ownerId,assigneeId);if(!member||member.role==='owner')return json(res,400,{error:'invalid_assignee'});}
  const placeholders=ids.map(()=>'?').join(',');const rows=db.prepare(`SELECT i.id,a.assignee_id FROM inquiries i JOIN listings l ON l.id=i.listing_id LEFT JOIN inquiry_assignments a ON a.inquiry_id=i.id AND a.owner_id=l.seller_id WHERE l.seller_id=? AND i.id IN (${placeholders})`).all(ownerId,...ids);
  if(rows.length!==ids.length)return json(res,404,{error:'inquiry_not_found',message:'חלק מהפניות אינן שייכות לעסק. לא בוצע שינוי.'});
  const changed=rows.filter(row=>(row.assignee_id||null)!==assigneeId);if(!changed.length)return json(res,200,{ok:true,updated:0,assignee_id:assigneeId});
  const now=new Date().toISOString();db.exec('BEGIN IMMEDIATE');try{
   const upsert=db.prepare('INSERT INTO inquiry_assignments(inquiry_id,owner_id,assignee_id,assigned_by,assigned_at) VALUES(?,?,?,?,?) ON CONFLICT(inquiry_id) DO UPDATE SET owner_id=excluded.owner_id,assignee_id=excluded.assignee_id,assigned_by=excluded.assigned_by,assigned_at=excluded.assigned_at');
   const remove=db.prepare('DELETE FROM inquiry_assignments WHERE inquiry_id=? AND owner_id=?');const log=db.prepare('INSERT INTO inquiry_activity(id,inquiry_id,seller_id,action,old_value,new_value,created_at,actor_id) VALUES(?,?,?,?,?,?,?,?)');
   for(const row of changed){if(assigneeId)upsert.run(row.id,ownerId,assigneeId,me.id,now);else remove.run(row.id,ownerId);log.run(randomUUID(),row.id,ownerId,'assigned_to',row.assignee_id||'',assigneeId||'',now,me.id);}
   db.exec('COMMIT');return json(res,200,{ok:true,updated:changed.length,assignee_id:assigneeId,assigned_at:assigneeId?now:null});
  }catch(err){db.exec('ROLLBACK');throw err;}
 }
 if(req.method==='POST'&&url.pathname==='/api/me/inquiries/bulk-update'){
  if(!me)return json(res,401,{error:'login_required'});const tm=teamOwnerForUser(me.id),role=tm?.role||'owner',ownerId=tm?.owner_id||me.id;if(!['owner','admin'].includes(role))return json(res,403,{error:'team_bulk_restricted'});
  const x=await body(req),ids=Array.isArray(x.ids)?[...new Set(x.ids.filter(v=>typeof v==='string'&&v.length<=80))]:[];
  const hasStatus=Object.hasOwn(x,'status'),hasPriority=Object.hasOwn(x,'priority'),hasFollowUp=Object.hasOwn(x,'follow_up_at');
  if(!ids.length||ids.length>50||(!hasStatus&&!hasPriority&&!hasFollowUp)||Object.keys(x).some(k=>!['ids','status','priority','follow_up_at'].includes(k)))return json(res,400,{error:'invalid_bulk_inquiry_request',message:'יש לבחור עד 50 פניות ולציין לפחות שדה אחד לעדכון.'});
  if(hasStatus&&!['new','contacted','closed'].includes(x.status))return json(res,400,{error:'invalid_inquiry_status'});
  if(hasPriority&&!['high','normal','low'].includes(x.priority))return json(res,400,{error:'invalid_inquiry_priority'});
  if(hasFollowUp&&x.follow_up_at!==null&&x.follow_up_at!==''&&(typeof x.follow_up_at!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x.follow_up_at)||new Date(x.follow_up_at+'T00:00:00Z').toISOString().slice(0,10)!==x.follow_up_at))return json(res,400,{error:'invalid_follow_up_date'});
  const placeholders=ids.map(()=>'?').join(',');
  const rows=db.prepare(`SELECT i.id,i.seller_status,i.seller_priority,i.follow_up_at FROM inquiries i JOIN listings l ON l.id=i.listing_id WHERE l.seller_id=? AND i.id IN (${placeholders})`).all(ownerId,...ids);
  if(rows.length!==ids.length)return json(res,404,{error:'inquiry_not_found',message:'חלק מהפניות אינן שייכות לחשבון או שאינן זמינות. לא בוצע שינוי.'});
  const now=new Date().toISOString();db.exec('BEGIN IMMEDIATE');
  try{
   const fields=[],values=[];if(hasStatus){fields.push('seller_status=?');values.push(x.status);}if(hasPriority){fields.push('seller_priority=?');values.push(x.priority);}if(hasFollowUp){fields.push('follow_up_at=?');values.push(x.follow_up_at||null);}fields.push('seller_updated_at=?');values.push(now);
   const update=db.prepare(`UPDATE inquiries SET ${fields.join(',')} WHERE id=? AND listing_id IN (SELECT id FROM listings WHERE seller_id=?)`);
   const log=db.prepare('INSERT INTO inquiry_activity(id,inquiry_id,seller_id,action,old_value,new_value,created_at,actor_id) VALUES(?,?,?,?,?,?,?,?)');
   for(const row of rows){update.run(...values,row.id,ownerId);for(const [field,oldValue,newValue] of [['status',row.seller_status,hasStatus?x.status:row.seller_status],['priority',row.seller_priority,hasPriority?x.priority:row.seller_priority],['follow_up',row.follow_up_at||'',hasFollowUp?(x.follow_up_at||''):(row.follow_up_at||'')]])if(oldValue!==newValue)log.run(randomUUID(),row.id,ownerId,field,String(oldValue??''),String(newValue??''),now,me.id);}
   db.exec('COMMIT');return json(res,200,{ok:true,updated:rows.length,status:hasStatus?x.status:undefined,priority:hasPriority?x.priority:undefined,follow_up_at:hasFollowUp?(x.follow_up_at||null):undefined,updated_at:now});
  }catch(err){db.exec('ROLLBACK');throw err;}
 }
 const sellerInquiry=url.pathname.match(/^\/api\/me\/inquiries\/([\w-]+)$/);
 if(sellerInquiry&&req.method==='PATCH'){
  if(!me)return json(res,401,{error:'login_required'});const x=await body(req),status=String(x.status||'');if(!['new','contacted','closed'].includes(status))return json(res,400,{error:'invalid_inquiry_status'});if(typeof x.note!=='undefined'&&(typeof x.note!=='string'||x.note.length>1000))return json(res,400,{error:'invalid_inquiry_note'});if(typeof x.buyer_update!=='undefined'&&(typeof x.buyer_update!=='string'||x.buyer_update.length>500))return json(res,400,{error:'invalid_buyer_update'});const permission=inquiryPermission(sellerInquiry[1],me.id);if(!permission)return json(res,404,{error:'inquiry_not_found'});const existing=db.prepare(`SELECT i.seller_priority,i.follow_up_at,i.buyer_update,i.buyer_id,i.listing_id FROM inquiries i WHERE i.id=?`).get(sellerInquiry[1]);const priority=x.priority??existing.seller_priority??'normal';if(!['high','normal','low'].includes(priority))return json(res,400,{error:'invalid_inquiry_priority'});const follow=x.follow_up_at??existing.follow_up_at??'';const followDate=follow===''?null:new Date(follow+'T00:00:00Z');if(typeof follow!=='string'||(follow!==''&&(!/^\d{4}-\d{2}-\d{2}$/.test(follow)||!Number.isFinite(followDate?.getTime())||followDate.toISOString().slice(0,10)!==follow)))return json(res,400,{error:'invalid_follow_up_date'});const note=String(x.note??'').trim(),buyerUpdate=x.buyer_update===undefined?(existing.buyer_update||''):x.buyer_update.trim(),now=new Date().toISOString();const previous=db.prepare('SELECT seller_status,seller_note,seller_priority,follow_up_at,buyer_update FROM inquiries WHERE id=?').get(sellerInquiry[1]);const result=db.prepare(`UPDATE inquiries SET seller_status=?,seller_note=?,buyer_update=?,seller_priority=?,follow_up_at=?,seller_updated_at=? WHERE id=? AND listing_id IN (SELECT id FROM listings WHERE seller_id=?)`).run(status,note,buyerUpdate,priority,follow||null,now,sellerInquiry[1],permission.owner_id);if(!result.changes)return json(res,404,{error:'inquiry_not_found'});const activity=db.prepare('INSERT INTO inquiry_activity(id,inquiry_id,seller_id,action,old_value,new_value,created_at,actor_id) VALUES(?,?,?,?,?,?,?,?)');for(const [field,oldValue,newValue] of [['status',previous.seller_status,status],['priority',previous.seller_priority,priority],['follow_up',previous.follow_up_at||'',follow||''],['private_note',previous.seller_note||'',note],['buyer_update',previous.buyer_update||'',buyerUpdate]])if(String(oldValue??'')!==String(newValue??''))activity.run(randomUUID(),sellerInquiry[1],permission.owner_id,field,String(oldValue??''),String(newValue??''),now,me.id);if(buyerUpdate&&buyerUpdate!==existing.buyer_update&&existing.buyer_id&&notificationEnabled(existing.buyer_id,'inquiry')){const l=db.prepare('SELECT make,model,year FROM listings WHERE id=?').get(existing.listing_id);db.prepare("INSERT INTO notifications(id,user_id,listing_id,type,title,message,created_at) VALUES(?,?,?,'inquiry',?,?,?)").run(randomUUID(),existing.buyer_id,existing.listing_id,'עדכון מהמוכר לגבי הפנייה שלך',`${l.make} ${l.model} ${l.year}: ${buyerUpdate}`,now);}return json(res,200,{ok:true,status,note,buyer_update:buyerUpdate,priority,follow_up_at:follow||null,updated_at:now});
 }
 const listingImages=url.pathname.match(/^\/api\/me\/listings\/([\w-]+)\/images$/);
 if(listingImages&&req.method==='POST'){
  if(!me)return json(res,401,{error:'login_required'});
  const tm=teamOwnerForUser(me.id),role=tm?.role||'owner',ownerId=tm?.owner_id||me.id;
  if(!['owner','admin'].includes(role))return json(res,403,{error:'team_listing_restricted'});
  if(limited(`photo-upload:${ownerId}:${req.socket.remoteAddress}`,30))return json(res,429,{error:'rate_limited',message:'בוצעו יותר מדי ניסיונות להעלאת תמונות. נסו שוב בעוד מספר דקות.'});
  const listing=db.prepare("SELECT id,status FROM listings WHERE id=? AND seller_id=? AND status!='deleted'").get(listingImages[1],ownerId);if(!listing)return json(res,404,{error:'listing_not_found'});
  const b=await rawBody(req);const type=imageType(b);if(!type||b.length<100)return json(res,415,{error:'unsupported_image',message:'אפשר להעלות תמונות JPG, PNG או WEBP בלבד'});
  const contentHash=createHash('sha256').update(b).digest('hex');
  await mkdir(uploadRoot,{recursive:true});const id=randomUUID(),filePath=resolve(uploadRoot,id+type.ext);
  db.exec('BEGIN IMMEDIATE');
  try{
   const currentListing=db.prepare("SELECT id,status FROM listings WHERE id=? AND seller_id=? AND status!='deleted'").get(listing.id,ownerId);
   if(!currentListing){db.exec('ROLLBACK');return json(res,404,{error:'listing_not_found'});}
   if(db.prepare('SELECT 1 FROM listing_images WHERE listing_id=? AND content_hash=?').get(listing.id,contentHash)){db.exec('ROLLBACK');return json(res,409,{error:'duplicate_image',message:'התמונה הזאת כבר קיימת במודעה. בחרו תמונה אחרת.'});}
   const count=db.prepare('SELECT COUNT(*) AS n FROM listing_images WHERE listing_id=?').get(listing.id).n;
   if(count>=6){db.exec('ROLLBACK');return json(res,400,{error:'image_limit',message:'אפשר להעלות עד 6 תמונות למודעה'});}
   await writeFile(filePath,b,{flag:'wx'});
   const now=new Date().toISOString();
   db.prepare('INSERT INTO listing_images(id,listing_id,owner_id,mime,ext,size,created_at,content_hash,sort_order) VALUES(?,?,?,?,?,?,?,?,?)').run(id,listing.id,ownerId,type.mime,type.ext,b.length,now,contentHash,count);
   if(currentListing.status==='published'){
    db.prepare("UPDATE listings SET status='pending_review',updated_at=? WHERE id=? AND seller_id=? AND status='published'").run(now,listing.id,ownerId);
    db.prepare('INSERT INTO listing_activity(id,listing_id,owner_id,actor_id,action,old_value,new_value,created_at) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),listing.id,ownerId,me.id,'photos_updated','published','pending_review',now);
    db.prepare('INSERT INTO listing_review_history(id,listing_id,actor,decision,reason,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(),listing.id,'seller','resubmitted','המוכר הוסיף תמונה למודעה; נדרשת בדיקה מחדש',now);
   }
   db.exec('COMMIT');
  }catch(error){try{db.exec('ROLLBACK')}catch{}try{await unlink(filePath)}catch{}throw error;}
  return json(res,201,{id,url:'/media/'+id,status:listing.status==='published'?'pending_review':listing.status});
 }
 const imageOrder=url.pathname.match(/^\/api\/me\/listings\/([\w-]+)\/images\/order$/);if(imageOrder&&req.method==='PUT'){
  if(!me)return json(res,401,{error:'login_required'});const tm=teamOwnerForUser(me.id),role=tm?.role||'owner',ownerId=tm?.owner_id||me.id;if(!['owner','admin'].includes(role))return json(res,403,{error:'team_listing_restricted'});
  const listing=db.prepare("SELECT id FROM listings WHERE id=? AND seller_id=? AND status!='deleted'").get(imageOrder[1],ownerId);if(!listing)return json(res,404,{error:'listing_not_found'});
  const x=await body(req),ids=x.image_ids;if(!Array.isArray(ids)||ids.length>6||ids.some(id=>typeof id!=='string')||new Set(ids).size!==ids.length)return json(res,400,{error:'invalid_image_order'});
  db.exec('BEGIN IMMEDIATE');try{const current=db.prepare('SELECT id FROM listing_images WHERE listing_id=? ORDER BY sort_order,created_at,id').all(listing.id).map(r=>r.id);if(ids.length!==current.length||ids.some(id=>!current.includes(id))||current.some(id=>!ids.includes(id))){db.exec('ROLLBACK');return json(res,409,{error:'image_set_changed',message:'רשימת התמונות השתנתה. רעננו את המודעה ונסו שוב.'});}const update=db.prepare('UPDATE listing_images SET sort_order=? WHERE id=? AND listing_id=?');ids.forEach((id,index)=>update.run(index,id,listing.id));const currentListing=db.prepare('SELECT status FROM listings WHERE id=? AND seller_id=?').get(listing.id,ownerId);if(currentListing?.status==='published'){const now=new Date().toISOString();db.prepare("UPDATE listings SET status='pending_review',updated_at=? WHERE id=? AND status='published'").run(now,listing.id);db.prepare('INSERT INTO listing_activity(id,listing_id,owner_id,actor_id,action,old_value,new_value,created_at) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),listing.id,ownerId,me.id,'cover_photo_changed','published','pending_review',now);db.prepare('INSERT INTO listing_review_history(id,listing_id,actor,decision,reason,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(),listing.id,'seller','resubmitted','המוכר שינה את סדר התמונות או את תמונת השער; נדרשת בדיקה מחדש',now);}db.exec('COMMIT');}catch(error){try{db.exec('ROLLBACK')}catch{}throw error;}return json(res,200,{ok:true,images:imagesFor(listing.id)});
 }
 const imageDelete=url.pathname.match(/^\/api\/me\/images\/([\w-]+)$/);if(imageDelete&&req.method==='DELETE'){
  if(!me)return json(res,401,{error:'login_required'});
  const tm=teamOwnerForUser(me.id),role=tm?.role||'owner',ownerId=tm?.owner_id||me.id;if(!['owner','admin'].includes(role))return json(res,403,{error:'team_listing_restricted'});
  const row=db.prepare('SELECT i.id,i.ext,i.listing_id FROM listing_images i JOIN listings l ON l.id=i.listing_id WHERE i.id=? AND l.seller_id=?').get(imageDelete[1],ownerId);if(!row)return json(res,404,{error:'image_not_found'});
  db.exec('BEGIN IMMEDIATE');try{db.prepare('DELETE FROM listing_images WHERE id=? AND listing_id=?').run(row.id,row.listing_id);const remaining=db.prepare('SELECT id FROM listing_images WHERE listing_id=? ORDER BY sort_order,created_at,id').all(row.listing_id);const normalize=db.prepare('UPDATE listing_images SET sort_order=? WHERE id=? AND listing_id=?');remaining.forEach((image,index)=>normalize.run(index,image.id,row.listing_id));const currentListing=db.prepare('SELECT status FROM listings WHERE id=? AND seller_id=?').get(row.listing_id,ownerId);if(currentListing?.status==='published'){const now=new Date().toISOString();db.prepare("UPDATE listings SET status='pending_review',updated_at=? WHERE id=? AND status='published'").run(now,row.listing_id);db.prepare('INSERT INTO listing_activity(id,listing_id,owner_id,actor_id,action,old_value,new_value,created_at) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),row.listing_id,ownerId,me.id,'photo_removed','published','pending_review',now);db.prepare('INSERT INTO listing_review_history(id,listing_id,actor,decision,reason,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(),row.listing_id,'seller','resubmitted','המוכר הסיר תמונה מהמודעה; נדרשת בדיקה מחדש',now);}db.exec('COMMIT');}catch(error){try{db.exec('ROLLBACK')}catch{}throw error;}try{await unlink(resolve(uploadRoot,row.id+row.ext));}catch{}return json(res,200,{ok:true});
 }
 const media=url.pathname.match(/^\/media\/([\w-]+)$/);if(media&&req.method==='GET'){
  const row=db.prepare('SELECT i.id,i.mime,i.ext,l.status,l.seller_id FROM listing_images i JOIN listings l ON l.id=i.listing_id WHERE i.id=?').get(media[1]);
  if(!row||row.status==='deleted')return json(res,404,{error:'not_found'});
  if(row.status!=='published'){
   const membership=me?teamOwnerForUser(me.id):null,viewerOwnerId=membership?.owner_id||me?.id||'';
   if(!me||viewerOwnerId!==row.seller_id||!['owner','admin'].includes(membership?.role||'owner'))return json(res,404,{error:'not_found'});
  }
  const data=await readFile(resolve(uploadRoot,row.id+row.ext));res.writeHead(200,{'content-type':row.mime,'content-length':data.length,'cache-control':row.status==='published'?'public, max-age=3600':'private, no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; sandbox"});return res.end(data);
 }
 if(req.method==='POST'&&url.pathname==='/api/listings/report'){
  if(!me)return json(res,401,{error:'login_required'});const x=await body(req),allowed=['פרטים שגויים','מחיר מטעה','מודעה כפולה','חשד להונאה','רכב שכבר נמכר','תוכן לא מתאים'];if(!allowed.includes(x.reason)||typeof x.listing_id!=='string')return json(res,400,{error:'invalid_report'});const listing=db.prepare("SELECT id,seller_id FROM listings WHERE id=? AND status='published'").get(x.listing_id);if(!listing||listing.seller_id===me.id)return json(res,404,{error:'listing_not_found'});if(db.prepare('SELECT 1 FROM listing_reports WHERE listing_id=? AND user_id=?').get(listing.id,me.id))return json(res,409,{error:'already_reported'});const id=randomUUID();db.prepare("INSERT INTO listing_reports(id,listing_id,user_id,reason,message,status,created_at) VALUES(?,?,?,?,?,'open',?)").run(id,listing.id,me.id,x.reason,String(x.message||'').slice(0,1000),new Date().toISOString());return json(res,201,{ok:true,id});
 }
 if(req.method==='POST'&&url.pathname==='/api/admin/seller-plan'){if(!isAdmin(req))return json(res,401,{error:'unauthorized'});const x=await body(req),userId=String(x.user_id||''),plan=SELLER_PLANS[String(x.plan||'')];if(!userId||!plan)return json(res,400,{error:'invalid_seller_plan'});const r=db.prepare('UPDATE users SET seller_type=?,business_plan=? WHERE id=?').run(plan.type,plan.type==='business'?plan.plan:'',userId);return r.changes?json(res,200,{ok:true,usage:sellerUsage(userId)}):json(res,404,{error:'user_not_found'});}
 if(req.method==='GET'&&url.pathname==='/api/admin/plan-requests'){if(!isAdmin(req))return json(res,401,{error:'unauthorized'});return json(res,200,{items:db.prepare("SELECT r.id,r.requested_plan,r.created_at,u.id AS user_id,u.name,u.email,u.phone,u.seller_type,u.business_plan FROM seller_plan_requests r JOIN users u ON u.id=r.user_id WHERE r.status='pending' ORDER BY r.created_at ASC LIMIT 200").all()});}
 const planReview=url.pathname.match(/^\/api\/admin\/plan-requests\/([\w-]+)$/);if(planReview&&req.method==='POST'){if(!isAdmin(req))return json(res,401,{error:'unauthorized'});const x=await body(req),decision=String(x.decision||''),note=String(x.note||'').trim().slice(0,500);if(!['approve','reject'].includes(decision))return json(res,400,{error:'invalid_decision'});const request=db.prepare("SELECT * FROM seller_plan_requests WHERE id=? AND status='pending'").get(planReview[1]);if(!request)return json(res,404,{error:'request_not_found'});const now=new Date().toISOString();db.exec('BEGIN IMMEDIATE');try{if(decision==='approve'){const plan=SELLER_PLANS[request.requested_plan];db.prepare('UPDATE users SET seller_type=?,business_plan=? WHERE id=?').run(plan.type,plan.plan,request.user_id);}db.prepare("UPDATE seller_plan_requests SET status=?,reviewed_at=?,admin_note=? WHERE id=? AND status='pending'").run(decision==='approve'?'approved':'rejected',now,note,request.id);db.exec('COMMIT');return json(res,200,{ok:true,status:decision==='approve'?'approved':'rejected',usage:sellerUsage(request.user_id)});}catch(error){db.exec('ROLLBACK');throw error;}}

 if(req.method==='GET'&&url.pathname==='/api/admin/reports'){
  if(!isAdmin(req))return json(res,401,{error:'unauthorized'});return json(res,200,{items:db.prepare(`SELECT r.id,r.reason,r.message,r.status,r.created_at,l.id AS listing_id,l.make,l.model,l.year,l.status AS listing_status,u.name AS reporter_name FROM listing_reports r JOIN listings l ON l.id=r.listing_id JOIN users u ON u.id=r.user_id WHERE r.status='open' ORDER BY r.created_at ASC LIMIT 200`).all()});
 }
 const reportReview=url.pathname.match(/^\/api\/admin\/reports\/([\w-]+)$/);if(reportReview&&req.method==='POST'){if(!isAdmin(req))return json(res,401,{error:'unauthorized'});const x=await body(req);if(!['resolved','dismissed'].includes(x.status))return json(res,400,{error:'invalid_status'});const r=db.prepare("UPDATE listing_reports SET status=? WHERE id=? AND status='open'").run(x.status,reportReview[1]);return r.changes?json(res,200,{ok:true}):json(res,404,{error:'report_not_found'});}
 const reviewHistoryRoute=url.pathname.match(/^\/api\/admin\/listings\/([\w-]+)\/history$/);if(reviewHistoryRoute&&req.method==='GET'){if(!isAdmin(req))return json(res,401,{error:'unauthorized'});return json(res,200,{items:db.prepare('SELECT actor,decision,reason,created_at FROM listing_review_history WHERE listing_id=? ORDER BY created_at DESC LIMIT 100').all(reviewHistoryRoute[1])});}
 if(req.method==='GET'&&url.pathname==='/api/admin/pending'){
  if(!isAdmin(req))return json(res,401,{error:'unauthorized'});return json(res,200,{items:db.prepare("SELECT * FROM listings WHERE status='pending_review' ORDER BY CASE WHEN review_signals_json IS NOT NULL AND review_signals_json!='{}' THEN 0 ELSE 1 END,created_at ASC").all().map(x=>({...x,quality_json:x.quality_json,review_signals:(()=>{try{return JSON.parse(x.review_signals_json||'{}')}catch{return {status:'unavailable',signals:[]}}})(),images:imagesFor(x.id),disclosure:db.prepare('SELECT accident_history,service_history,test_until,known_faults FROM listing_disclosures WHERE listing_id=?').get(x.id)||null}))});
 }
 const review=url.pathname.match(/^\/api\/admin\/listings\/([\w-]+)\/review$/);if(req.method==='POST'&&review){
  if(!isAdmin(req))return json(res,401,{error:'unauthorized'});const x=await body(req);if(!['publish','request_changes','reject'].includes(x.decision))return json(res,400,{error:'invalid_decision'});
  const reason=String(x.reason||'').trim().slice(0,1000);if(x.decision!=='publish'&&reason.length<5)return json(res,400,{error:'review_reason_required',message:'יש לציין סיבה מפורטת של לפחות 5 תווים'});
  const listing=db.prepare("SELECT l.id,l.price,l.make,l.model,l.year,l.city,l.seller_id,l.mileage,l.owners,l.body_type,l.fuel_type,l.transmission,COALESCE(u.seller_type,'private') AS seller_type,(SELECT COUNT(*) FROM listing_images i WHERE i.listing_id=l.id) AS image_count FROM listings l LEFT JOIN users u ON u.id=l.seller_id WHERE l.id=? AND l.status='pending_review'").get(review[1]);if(!listing)return json(res,404,{error:'not_found_or_reviewed'});
  const now=new Date().toISOString();
  if(x.decision==='request_changes'||x.decision==='reject'){const status=x.decision==='request_changes'?'needs_changes':'rejected';db.exec('BEGIN IMMEDIATE');try{const current=db.prepare("SELECT id,seller_id FROM listings WHERE id=? AND status='pending_review'").get(review[1]);if(!current){db.exec('ROLLBACK');return json(res,409,{error:'listing_review_conflict',message:'המודעה כבר טופלה או שמצבה השתנה. יש לרענן את הרשימה.'});}const changed=db.prepare("UPDATE listings SET status=?,correction_reason=?,updated_at=? WHERE id=? AND status='pending_review'").run(status,reason,now,current.id);if(changed.changes!==1)throw new Error('listing_review_conflict');db.prepare('INSERT INTO listing_review_history(id,listing_id,actor,decision,reason,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(),current.id,'admin',x.decision,reason,now);if(current.seller_id&&notificationEnabled(current.seller_id,'listing_review'))db.prepare("INSERT INTO notifications(id,user_id,listing_id,type,title,message,created_at) VALUES(?,?,?,'listing_review',?,?,?)").run(randomUUID(),current.seller_id,current.id,x.decision==='request_changes'?'נדרשים תיקונים במודעה':'המודעה נדחתה',reason,now);db.exec('COMMIT');return json(res,200,{ok:true,status,reason});}catch(err){try{db.exec('ROLLBACK')}catch{}if(err.message==='listing_review_conflict')return json(res,409,{error:'listing_review_conflict'});throw err;}}
  db.exec('BEGIN IMMEDIATE');try{const current=db.prepare("SELECT l.id,l.price,l.make,l.model,l.year,l.city,l.description,l.seller_id,l.mileage,l.owners,l.body_type,l.fuel_type,l.transmission,COALESCE(u.seller_type,'private') AS seller_type,(SELECT COUNT(*) FROM listing_images i WHERE i.listing_id=l.id) AS image_count FROM listings l LEFT JOIN users u ON u.id=l.seller_id WHERE l.id=? AND l.status='pending_review'").get(review[1]);if(!current){db.exec('ROLLBACK');return json(res,409,{error:'listing_review_conflict',message:'המודעה כבר טופלה או שמצבה השתנה. יש לרענן את הרשימה.'});}Object.assign(listing,current);const previous=db.prepare('SELECT new_price FROM listing_price_history WHERE listing_id=? ORDER BY recorded_at DESC LIMIT 1').get(listing.id);
   const changed=db.prepare("UPDATE listings SET status='published' WHERE id=? AND status='pending_review'").run(listing.id);if(changed.changes!==1)throw new Error('listing_review_conflict');
   db.prepare('INSERT INTO listing_review_history(id,listing_id,actor,decision,reason,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(),listing.id,'admin','publish','המודעה אושרה לפרסום',now);
   db.prepare('INSERT INTO listing_price_history(id,listing_id,old_price,new_price,recorded_at) VALUES(?,?,?,?,?)').run(randomUUID(),listing.id,previous?.new_price??null,listing.price,now);
   let notified=0;if(previous&&listing.price<previous.new_price)notified+=notifyFavoritePriceChange(listing,previous.new_price,listing.price,now);
   // Notify each buyer once when a newly published listing matches at least one saved search.
   const newListing=previous===undefined;let searchNotified=0;
   if(newListing){
    const searches=db.prepare('SELECT user_id,name,filters_json FROM saved_searches WHERE user_id!=? AND alert_enabled=1 ORDER BY updated_at DESC').all(listing.seller_id||'').filter(x=>notificationEnabled(x.user_id,'new_listing'));
    const matches=(f,l)=>{const lower=v=>String(v??'').normalize('NFD').replace(/[\u0591-\u05C7]/gu,'').normalize('NFC').trim().toLocaleLowerCase('he-IL'),q=lower(f.q).slice(0,80),qTokens=[...new Set(q.split(/[\s,.;:|/\\_-]+/u).map(x=>x.trim()).filter(x=>x.length>=1))].slice(0,6),make=lower(f.make),city=lower(f.city),hay=[l.make,l.model,l.city,l.description].map(lower).join(' ');if(qTokens.some(term=>!hay.includes(term)))return false;if(make&&!lower(l.make).includes(make))return false;if(city&&!lower(l.city).includes(city))return false;if(f.minPrice!==undefined&&l.price<Number(f.minPrice)||f.maxPrice!==undefined&&l.price>Number(f.maxPrice))return false;if(f.minYear!==undefined&&l.year<Number(f.minYear)||f.maxYear!==undefined&&l.year>Number(f.maxYear))return false;if(f.minMileage!==undefined&&l.mileage<Number(f.minMileage)||f.maxMileage!==undefined&&l.mileage>Number(f.maxMileage))return false;if(f.maxOwners!==undefined&&l.owners>Number(f.maxOwners))return false;if(f.sellerType&&l.seller_type!==f.sellerType)return false;if(f.bodyType&&l.body_type!==f.bodyType)return false;if(f.fuelType&&!lower(l.fuel_type).includes(lower(f.fuelType)))return false;if(f.transmission&&l.transmission!==f.transmission)return false;if(f.withPhotos==='1'&&!l.image_count)return false;return true;};
    const byUser=new Map();for(const search of searches){let filters;try{filters=JSON.parse(search.filters_json)}catch{continue;}if(matches(filters,listing)){const arr=byUser.get(search.user_id)||[];arr.push(search.name);byUser.set(search.user_id,arr);}}
    const addSearchNotice=db.prepare("INSERT OR IGNORE INTO notifications(id,user_id,listing_id,type,title,message,created_at) VALUES(?,?,?,'new_listing',?,?,?)");
    for(const [userId,names] of byUser){const unique=[...new Set(names)];const label=unique.slice(0,2).join(' ו');addSearchNotice.run(randomUUID(),userId,listing.id,'נמצאה מודעה שמתאימה לחיפוש שלך',`${listing.make} ${listing.model} ${listing.year} פורסם ב־₪${listing.price.toLocaleString('he-IL')} ב${listing.city}. מתאים לחיפוש: ${label}${unique.length>2?' ועוד':''}.`,now);searchNotified++;}
   }
   db.exec('COMMIT');return json(res,200,{ok:true,status:'published',price_drop:!!previous&&listing.price<previous.new_price,notified,search_notified:searchNotified});
  }catch(err){db.exec('ROLLBACK');throw err;}
 }
 if(req.method==='POST'&&url.pathname==='/api/inquiries'){
  if(!me)return json(res,401,{error:'login_required'});
  if(limited(`inquiry:${me.id}`,15))return json(res,429,{error:'rate_limited',message:'נשלחו יותר מדי פניות בזמן קצר. נסו שוב מאוחר יותר.'});
  const x=await body(req),listingId=String(x.listing_id||''),message=typeof x.message==='string'?x.message.trim():'';
  const listing=db.prepare("SELECT id,seller_id FROM listings WHERE id=? AND status='published'").get(listingId);
  if(!listing||listing.seller_id===me.id||message.length<5||message.length>1000||/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(message))return json(res,400,{error:'invalid_inquiry',message:'יש לבדוק את פרטי הפנייה. ההודעה צריכה להכיל 5 עד 1,000 תווים.'});
  db.exec('BEGIN IMMEDIATE');
  try{
   const duplicate=db.prepare("SELECT id FROM inquiries WHERE buyer_id=? AND listing_id=? AND message=? AND created_at>=? ORDER BY created_at DESC LIMIT 1").get(me.id,listingId,message,new Date(Date.now()-10*60*1000).toISOString());
   if(duplicate){db.exec('ROLLBACK');return json(res,409,{error:'duplicate_inquiry',message:'כבר שלחת את אותה הפנייה למוכר. אפשר להמתין לתשובה או לערוך הודעה חדשה.'});}
   const id=randomUUID(),now=new Date().toISOString();db.prepare(`INSERT INTO inquiries(id,listing_id,name,phone,message,created_at,seller_id,buyer_id) VALUES(?,?,?,?,?,?,?,?)`).run(id,listingId,me.name,me.phone,message,now,listing.seller_id,me.id);if(listing.seller_id)db.prepare('INSERT INTO inquiry_activity(id,inquiry_id,seller_id,action,old_value,new_value,created_at) VALUES(?,?,?,?,?,?,?)').run(randomUUID(),id,listing.seller_id,'received','','',now);if(listing.seller_id&&notificationEnabled(listing.seller_id,'inquiry')){const l=db.prepare('SELECT make,model,year FROM listings WHERE id=?').get(listingId);db.prepare("INSERT INTO notifications(id,user_id,listing_id,type,title,message,created_at) VALUES(?,?,?,'inquiry',?,?,?)").run(randomUUID(),listing.seller_id,listingId,'התקבלה פנייה חדשה',`${me.name} שלח/ה פנייה לגבי ${l.make} ${l.model} ${l.year}.`,now);}db.exec('COMMIT');return json(res,201,{id,ok:true});
  }catch(error){try{db.exec('ROLLBACK')}catch{}throw error;}
 }
 if(req.method==='GET'&&url.pathname.startsWith('/api/'))return json(res,404,{error:'not_found'});
 const file=url.pathname==='/'?'index.html':url.pathname.slice(1),path=resolve(root,file);if(!path.startsWith(root+'/'))return json(res,403,{error:'forbidden'});const data=await readFile(path);const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8'};res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream','cache-control':'no-cache'});res.end(data);
 }catch(e){json(res,e.message==='body_too_large'?413:500,{error:e.message==='body_too_large'?'body_too_large':'server_error'});}});
const port=Number(process.env.PORT||8787);if(process.env.NODE_ENV!=='test')server.listen(port,()=>console.log(`AutoMarket v4.9.66 on http://localhost:${port}`));
export {server,db,analyzeMileageEvidence,parseMileageValue,parseEvidenceDate,checkListingConsistency};
