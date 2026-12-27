import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
test('buyer saved vehicles provide distinct empty and no-match recovery actions', () => {
  assert.match(html, /buyerFavoritesCache\.length\?'<div class="empty-state"><h3>לא נמצאו רכבים מתאימים<\/h3>/);
  assert.match(html, /data-clear-favorite-filters/);
  assert.match(html, /filter\.value='all';renderBuyerFavoriteCards\(\);search\?\.focus\(\)/);
  assert.match(html, /עוד לא שמרת רכבים/);
  assert.match(html, /href="#carsSection">לחיפוש רכבים/);
});

test('seller navigation is focused on marketplace essentials, not CRM tasks', () => {
  assert.doesNotMatch(html, /id="myWorkQueue"/);
  assert.match(html, /simple-inquiries/);
  assert.match(html, /simple-team-panel/);
  assert.doesNotMatch(html, /id="teamInventoryOverview"|id="teamInventoryActions"|id="leadPerformance"|id="applyBulkLeadAssignment"/);
  assert.doesNotMatch(html, /תיבת הפניות שלך|ביצועי טיפול בפניות|יצירת משימת טיפול|שיוך קבוצתי/);
  assert.match(html, /id="myListings"/);
  assert.match(html, /id="myInquiries"/);
  assert.match(html, /id="myFavorites"/);
  assert.match(html, /id="mySavedSearches"/);
  assert.match(html, /ניהול פשוט של העסק/);
});

test('business package comparison shows the agreed listing and user quotas', () => {
  assert.match(html, /plans=\[\['basic','עסק בסיסית',15,2/);
  assert.match(html, /\['advanced','עסק מתקדמת',30,5/);
  assert.match(html, /\['premium','עסק פרימיום',50,10/);
  assert.match(html, /חבילת מוכר פרטי: 5 מודעות ומשתמש אחד/);
  assert.match(html, /עד \$\{seats\} משתמשים בחשבון/);
});

test('buyer marketplace core remains available', () => {
  for (const id of ['carsSection','advancedFilters','comparePanel','publish','vehicleLookup']) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(html, /v365-simple-marketplace/);
});

test('buyer search displays removable active filter chips and supports clearing all', () => {
  assert.match(html, /id="activeFilterSummary"/);
  assert.match(html, /function renderActiveFilterSummary\(\)/);
  assert.match(html, /data-clear-filter="all"/);
  assert.match(html, /data-clear-filter="withPhotos"/);
  assert.match(html, /renderActiveFilterSummary\(\);/);
});

test('buyer cards surface seller declarations without implying independent verification', () => {
  assert.match(html, /class="seller-declarations"/);
  assert.match(html, /המוכר מצהיר: ללא תאונות/);
  assert.match(html, /היסטוריית תאונות: לא צוינה/);
  assert.match(html, /המוכר מצהיר: תיעוד טיפולים קיים/);
  assert.match(html, /פרטי הרכב טרם אומתו באופן עצמאי/);
});


test('vehicle comparison can focus on differences and remove one selected vehicle', () => {
  assert.match(html, /compareDifferencesToggle/);
  assert.match(html, /toggleCompareDifferences/);
  assert.match(html, /data-compare-different/);
  assert.match(html, /compare-only-differences/);
  assert.match(html, /compare-remove/);
  assert.match(html, /הצגת הבדלים בלבד/);
});


test('seller inquiry inbox is a simple message-and-contact view, not a CRM workflow', () => {
  assert.match(html, /הודעות מקונים/);
  assert.match(html, /פתיחת WhatsApp/);
  assert.match(html, /התקשרות · \$\{esc\(x\.phone\)\}/);
  assert.doesNotMatch(html, /lead-status|lead-note|lead-followup|lead-priority|lead-log-contact|team-bulk-assignment/);
});

test('buyer search includes minimum mileage and seller-type criteria in removable and shareable filters', () => {
  for (const id of ['filterMinMileage','filterMaxMileage','filterSellerType']) assert.match(html,new RegExp(`id="${id}"`));
  assert.match(html,/minMileage:document\.querySelector/);
  assert.match(html,/sellerType:document\.querySelector/);
  assert.match(html,/minMileage:'#filterMinMileage'/);
  assert.match(html,/sellerType:'#filterSellerType'/);
});

test('vehicle details can be shared with native share and clipboard fallbacks', () => {
  assert.match(html, /shareVehicleListing\(/);
  assert.match(html, /navigator\.share\(shareData\)/);
  assert.match(html, /navigator\.clipboard\?\.writeText/);
  assert.match(html, /קישור ישיר למודעה הועתק/);
});

test('direct vehicle links reopen the selected listing without an account', () => {
  assert.match(html, /searchParams\.set\('listing',id\)/);
  assert.match(html, /get\('listing'\)/);
  assert.match(html, /window\.showListingDetails\?\.\(sharedListing\)/);
  assert.match(html, /id="v372-safe-listing-share"/);
});

test('vehicle share buttons keep listing titles out of executable inline JavaScript', () => {
  assert.match(html, /data-share-listing="\$\{esc\(x\.id\)\}"/);
  assert.ok(html.includes('data-share-title="${esc(`${x.make} ${x.model} ${x.year}`)}"'));
  assert.match(html, /document\.addEventListener\('click',event=>\{const button=event\.target\.closest\('\[data-share-listing\]'\)/);
  assert.doesNotMatch(html, /onclick=\"shareVehicleListing\(/);
});

test('direct share action validates listing identifiers and handles a late-loaded document', () => {
  assert.match(html, /if\(!\/\^\[a-f0-9-\]\{12,64\}\$\/i\.test\(String\(id\)\)\)/);
  assert.match(html, /if\(document\.readyState==='loading'\)window\.addEventListener\('DOMContentLoaded',openShared/);
  assert.match(html, /else openShared\(\)/);
});

test('buyer search progressively loads results in pages without changing the shareable filter URL', () => {
  assert.match(html, /const LISTING_PAGE_SIZE=24/);
  assert.match(html, /window\.loadMoreListings=\(\)=>/);
  assert.match(html, /מציג \$\{visibleCars\.length/);
  assert.match(html, /הצגת 24 מודעות נוספות/);
  assert.match(html, /load\('replace',true\)/);
});

test('v3.74 buyer search validates reversed ranges before requesting listings', () => {
  assert.match(html, /function validateSearchFilters\(\)/);
  for (const [min, max] of [['filterMinPrice','filterMaxPrice'],['filterMinYear','filterMaxYear'],['filterMinMileage','filterMaxMileage']]) {
    assert.ok(html.includes(`['${min}','${max}'`), `missing validation pair ${min}/${max}`);
  }
  assert.match(html, /if\(!append&&!validateSearchFilters\(\)\)return/);
  assert.match(html, /id="searchValidation" class="search-validation" role="alert"/);
});

test('v3.74 reset clears query, filters, quick filters and sort without duplicate search', () => {
  assert.match(html, /querySelectorAll\('#q,#filterMake,#filterCity/);
  assert.match(html, /querySelector\('#sortListings'\)\.value='newest'/);
  assert.match(html, /if\(key==='all'\)\{document\.querySelector\('#clearFilters'\)\.click\(\);return;\}/);
});


test('buyer vehicle cards distinguish private and business sellers and open public storefronts', () => {
  assert.match(html, /class=\"seller-chip \$\{x\.seller_type==='business'\?'business':'private'\}\"/);
  assert.match(html, /openSellerProfile\('\$\{esc\(x\.seller_id\|\|''\)\}'\)/);
  assert.match(html, /seller_display_name/);
  assert.match(html, /v375-public-seller-identity/);
});


test('v3.76 vehicle detail gallery supports accessible navigation on desktop and mobile', () => {
  assert.match(html, /id="detailGalleryStage"/);
  assert.match(html, /aria-label="התמונה הקודמת"/);
  assert.match(html, /aria-label="התמונה הבאה"/);
  assert.match(html, /document\.querySelector\('#listingDialog'\)\.addEventListener\('keydown'/);
  assert.match(html, /detailTouchStartX/);
  assert.match(html, /תמונת רכב \$\{detailImageIndex\+1\} מתוך \$\{detailImages\.length\}/);
  assert.match(html, /detail-gallery-nav/);
});

test('v3.77 price history distinguishes asking-price decreases and increases without implying sale prices', () => {
  assert.match(html, /price-history-list/);
  assert.match(html, /class=\"price-history-change \$\{direction\}\"/);
  assert.ok(html.includes("delta<0?'down':delta>0?'up':'same'"));
  assert.match(html, /שינויים במחיר המבוקש שתועדו במערכת/);
  assert.match(html, /אלה אינם מחירי עסקאות/);
  assert.match(html, /v3\.77 — readable asking-price history timeline/);
  assert.match(html, /אין עדיין היסטוריית מחיר זמינה/);
});

test('v3.78 seller listing form validates Israeli contact numbers and explains photo draft persistence', () => {
  assert.match(html, /pattern="\(\?:0\[2-9\]\[0-9\]\{7,8\}\|972\[2-9\]\[0-9\]\{7,8\}\)"/);
  assert.match(html, /תמונות שנבחרו אינן נשמרות בטיוטה/);
  assert.match(html, /הועלו \$\{uploaded\} מתוך \$\{eligible\.length\} תמונות/);
  assert.match(html, /שאר הקבצים לא נוספו/);
  assert.match(html, /v3\.81 — consistent seller test-expiry status across search cards/);
});


test('v3.79 vehicle cards show seller-declared test and known faults without implying verification', async () => {
  assert.match(html, /היקף פרטים \$\{completeness\}%/);
  assert.match(html, /אינו ציון אמינות או איכות/);
  assert.match(html, /טסט עד:/);
  assert.match(html, /המוכר דיווח על פגמים:/);
  assert.match(html, /תוקף טסט: לא צוין/);
  assert.match(html, /פגמים ידועים: לא צוינו/);
});

test('v3.80 publishing readiness separately tracks test expiry and five completion areas', () => {
  assert.match(html, /const checks=\[\['פרטי הרכב'/);
  assert.match(html, /\['תאריך טסט',Boolean\(testUntil\)\]/);
  assert.match(html, /מתוך 5 שלבים מוכנים/);
});

test('v3.80 pre-publish review distinguishes review findings from optional information', () => {
  assert.match(html, /לבדיקה/);
  assert.match(html, /להשלמה אפשרית/);
  assert.match(html, /היקף הפרטים/);
});


test('v3.81 seller test-expiry status is consistent across cards and detail pages', () => {
  assert.match(html, /function formatSellerTestStatus\(value\)/);
  assert.match(html, /טסט פג תוקף/);
  assert.match(html, /טסט בתוקף עד/);
  assert.match(html, /נותרו \$\{days\} ימים/);
  assert.match(html, /test-\$\{testStatus\.state\}/);
  assert.match(html, /סטטוס טסט לפי הצהרת המוכר/);
  assert.match(html, /תאריך שנמסר בהצהרת המוכר; לא אומת מול מקור חיצוני/);
});


test('v3.82 comparison treats missing numeric data as unknown rather than a zero or advantage', () => {
  assert.match(html, /function renderCompare\(\)/);
  assert.match(html, /const metricValue=\(car,key\)=>/);
  assert.match(html, /compare-missing/);
  assert.match(html, /יתרון מספרי/);
  assert.match(html, /values\.map\(v=>v===null\?'__missing__'/);
  assert.match(html, /לא נמסר/);
});

test('v3.82 comparison is keyboard-scrollable, mobile-friendly and keeps difference-only state', () => {
  assert.match(html, /role=\"region\" aria-label=\"טבלת השוואת רכבים, ניתן לגלול לצדדים\"/);
  assert.match(html, /compareDifferencesOnly/);
  assert.match(html, /position:sticky;right:0/);
  assert.match(html, /compare-table td\{min-width:145px/);
  assert.match(html, /v3\.82 — comparison clarity/);
});

test('v3.83 broken vehicle photos recover to an accessible visual fallback', () => {
  assert.match(html, /function restoreCardImageFallback\(img\)/);
  assert.match(html, /onerror="restoreCardImageFallback\(this\)"/);
  assert.match(html, /תמונת הרכב אינה זמינה/);
  assert.match(html, /התמונה אינה זמינה כרגע/);
});

test('v3.83 comparison selection gives immediate, accessible feedback', () => {
  assert.match(html, /הרכב נוסף להשוואה/);
  assert.match(html, /ההשוואה מופיעה מעל תוצאות החיפוש/);
  assert.match(html, /aria-label="\$\{selected\?'הסרת הרכב מההשוואה':'הוספת הרכב להשוואה'\}/);
  assert.match(html, /id="compareCount" aria-live="polite"/);
});


test('v3.84 vehicle cards use a readable full-width layout on common phone widths', () => {
  assert.match(html, /v3\.84 — readable full-width vehicle cards on common phone widths/);
  assert.match(html, /@media\(max-width:480px\)/);
  assert.match(html, /\.grid\{grid-template-columns:minmax\(0,1fr\);gap:15px\}/);
  assert.match(html, /\.car\{display:flex;flex-direction:column;min-height:0;border-radius:18px\}/);
  assert.match(html, /\.photo\{height:auto;min-height:0;aspect-ratio:16\/9\}/);
  assert.match(html, /\.card-actions\{grid-template-columns:minmax\(0,1fr\) auto;gap:8px\}/);
});

test('v3.86 shared search links accept only bounded, supported filter values', () => {
  assert.match(html, /function parseShareableSearchParams\(search\)/);
  assert.match(html, /numericRules=\{minPrice:\[0,50000000\]/);
  assert.match(html, /sellerType:\['private','business'\]/);
  assert.match(html, /out\.withPhotos='1'/);
  assert.match(html, /function restoreSearchFromUrl\(\)\{const p=parseShareableSearchParams\(location\.search\)/);
});
test('v3.86 shared search restoration resets unsupported sort values to newest', () => {
  assert.match(html, /document\.querySelector\('#sortListings'\)\.value=p\.sort\|\|'newest'/);
  assert.match(html, /sort:\['newest','relevance','price_asc','price_desc','mileage_asc','year_desc','price_drop','info_desc'\]/);
});
test('v3.86 shared search text is length-bounded and rejects control or markup characters', () => {
  assert.match(html, /textLimits=\{q:120,make:80,city:80,fuelType:80\}/);
  assert.match(html, /!\/\[<>\\u0000-\\u001f\]\/\.test\(value\)/);
});

test('seller inventory provides accessible removal controls for individual listing photos', () => {
  assert.match(html, /seller-managed-photos/);
  assert.match(html, /seller-photo-remove/);
  assert.match(html, /window\.removeListingImage=async/);
  assert.match(html, /aria-label="הסרת תמונה/);
});


test('inspection directory treats external map metadata as untrusted input', () => {
  const server = readFileSync(new URL('../server.mjs', import.meta.url), 'utf8');
  assert.match(server, /function safeExternalHttpUrl\(value\)/);
  assert.match(server, /\['https:',\s*'http:'\]\.includes\(url\.protocol\)/);
  assert.match(server, /function safeContactPhone\(value\)/);
  assert.match(server, /website:safeExternalHttpUrl\(tags\.website\|\|tags\['contact:website'\]\)/);
  assert.match(server, /phone:safeContactPhone\(tags\.phone\|\|tags\['contact:phone'\]\)/);
  assert.match(server, /function cacheInspection\(key,data\)/);
  assert.match(server, /inspectionCache\.size>=80/);
  assert.match(server, /invalid_geocoder_coordinates/);
});


test('seller listing drafts are versioned, expire after 30 days and migrate older drafts safely', () => {
  assert.match(html, /LISTING_DRAFT_KEY='automarket\.listingDraft\.v2'/);
  assert.match(html, /LISTING_DRAFT_TTL=30\*24\*60\*60\*1000/);
  assert.match(html, /draft\.schema!==2/);
  assert.match(html, /LISTING_DRAFT_FIELDS\.has\(name\)/);
  assert.match(html, /window\.addEventListener\('pagehide'/);
  assert.match(html, /תמונות צריך לבחור מחדש/);
});

test('seller photo selection rejects empty, unsupported and oversized files and preserves six-photo cap', () => {
  assert.match(html, /file\.size<=0/);
  assert.match(html, /file\.size>5\*1024\*1024/);
  assert.match(html, /selectedListingPhotos\.length>=6/);
  assert.match(html, /image\/webp/);
});

test('v3.99 seller drafts can be exported and safely imported as portable text-only backups', () => {
  assert.match(html, /id="exportListingDraft"/);
  assert.match(html, /id="importListingDraft"/);
  assert.match(html, /accept="application\/json,\.json"/);
  assert.match(html, /format:'automarket-listing-draft',schema:2/);
  assert.match(html, /function validatePortableDraft\(input\)/);
  assert.match(html, /LISTING_DRAFT_FIELDS\.has\(name\)/);
  assert.match(html, /file\.size>32768/);
  assert.match(html, /JSON\.stringify\(values\)\.length>16000/);
  assert.match(html, /ייבוא הגיבוי יחליף את הטיוטה המקומית הקיימת/);
  assert.match(html, /תמונות אינן נכללות/);
  assert.match(html, /URL\.createObjectURL\(blob\)/);
});


test('v4.1 homepage vehicle categories apply supported search filters and toggle accessibly', () => {
  for (const query of ['SUV','משפחתית','היברידי','חשמלי','קטנות']) {
    assert.ok(html.includes(`data-query="${query}" aria-pressed="false"`));
  }
  assert.match(html, /document\.querySelectorAll\('\.v350-category\[data-query\]'\)\.forEach/);
  assert.match(html, /setAttribute\('aria-pressed','true'\)/);
  assert.match(html, /filterFuelType'\)\.value=query/);
  assert.match(html, /filterBodyType'\)\.value='SUV'/);
  assert.match(html, /carsSection'\)\.scrollIntoView/);
});

test('v4.1 respects operating-system reduced-motion preferences', () => {
  assert.match(html, /prefers-reduced-motion:reduce/);
  assert.match(html, /scroll-behavior:auto!important/);
});


test('v4.9.1 visible footer version matches the release', () => {
  assert.match(html, /גרסת אבטיפוס 4\.9\.72/);
});
test('v4.9.1 existing seller listings expose accessible photo ordering and cover selection', () => {
  const server = readFileSync(new URL('../server.mjs', import.meta.url), 'utf8');
  assert.match(server, /ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0/);
  assert.match(server, /ORDER BY sort_order ASC,created_at ASC,id ASC/);
  assert.match(server, /imageOrder=url/);
  assert.match(html, /moveListingImage/);
  assert.match(html, /תמונת שער/);
  assert.match(html, /aria-label="הזזת תמונה/);
});


test('v4.2 saved-search cards keep user-controlled names out of inline JavaScript', () => {
  const start = html.indexOf("document.querySelector('#mySavedSearches').onclick=async()=>");
  const end = html.indexOf("document.querySelector('#mySentInquiries').onclick=async()=>", start);
  assert.ok(start >= 0 && end > start, 'saved-search manager block exists');
  const block = html.slice(start, end);
  assert.match(block, /data-saved-name="\$\{esc\(x\.name\)\}"/);
  assert.match(block, /data-saved-action="rename"/);
  assert.match(block, /box\.onclick=async event=>/);
  assert.match(block, /event\.target\.closest\('\[data-saved-action\]'\)/);
  assert.doesNotMatch(block, /onclick="(?:applySavedSearch|renameSavedSearch|deleteSavedSearch|toggleSavedSearchAlerts)/);
  assert.match(block, /confirm\('למחוק את החיפוש השמור\?'/);
  assert.match(block, /data-saved-reload/);
});


test('v4.4 seller publishing form exposes server-aligned text and numeric limits', () => {
  assert.match(html, /name="make" required minlength="2" maxlength="60"/);
  assert.match(html, /name="model" required maxlength="80"/);
  assert.match(html, /name="price" type="number" min="1000" max="10000000" step="1"/);
  assert.match(html, /name="mileage" type="number" min="0" max="1000000" step="1"/);
  assert.match(html, /name="city" required minlength="2" maxlength="80"/);
  assert.match(html, /name="make" list="vehicleMakeOptions" required minlength="2" maxlength="60"/);
  assert.match(html, /name="model" list="vehicleModelOptions" required maxlength="80"/);
  assert.match(html, /גרסת אבטיפוס 4\.9\.72/);
});


test('v4.5 seller live preview shows selected cover photo and clearly labeled seller declarations', () => {
  assert.match(html, /id=\"previewVehicleCover\" hidden/);
  assert.match(html, /id=\"previewVehicleImage\"/);
  assert.match(html, /id=\"previewPhotoCount\"/);
  assert.match(html, /coverImage\.src=firstPhoto\.previewUrl/);
  for (const id of ['previewAccidentDisclosure','previewServiceDisclosure','previewTestDisclosure','previewFaultDisclosure']) assert.match(html, new RegExp(`id=\"${id}\"`));
  assert.match(html, /אינם אימות עצמאי/);
  assert.match(html, /תמונת שער/);
});

test('v4.9.29 seller must review and explicitly confirm listing details before submission', () => {
  assert.match(html, /listingReviewApproved=false,listingSubmissionInFlight=false/);
  assert.match(html, /if\(listingSubmissionInFlight\)return/);
  assert.match(html, /בדוק את פרטי המודעה/);
  assert.match(html, /בדקתי — שליחת המודעה לבדיקה/);
  assert.match(html, /חזרה לעריכה/);
  assert.match(html, /ההצהרות נמסרו על ידי המוכר ולא אומתו באופן עצמאי/);
  assert.match(html, /מחיר מבוקש/);
  assert.match(html, /listingFormElement\.addEventListener\(eventName/);
});


test('account navigation keeps core seller actions visible and groups secondary account tools', () => {
  assert.match(html, /class="tabs account-primary-nav"[\s\S]*?id="myListings"[\s\S]*?id="myInquiries"[\s\S]*?id="mySellerProfile"/);
  assert.match(html, /<details class="account-secondary"><summary>עוד באזור האישי<\/summary>/);
  for (const id of ['mySentInquiries','myFavorites','mySavedSearches','myNotifications','logout','logoutAll']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
});

test('new-listing photo upload progress and partial-success messages interpolate real counts', () => {
  assert.match(html, /status\.textContent=`מעלה תמונה \${index\+1} מתוך \${eligible\.length}…`/);
  assert.match(html, /showToast\(`\${uploaded} תמונות נוספו למודעה\.`\)/);
  assert.match(html, /status\.textContent=`הועלו \${uploaded} מתוך \${eligible\.length} תמונות\. \${failures\.length} נכשלו: \${names}\.`/);
  assert.match(html, /status\.textContent=`כל \${uploaded} התמונות הועלו בהצלחה\. המודעה ממתינה לבדיקה\.`/);
  assert.doesNotMatch(html, /status\.textContent='מעלה תמונה \${index\+1}/);
});

test('buyers can save the current search directly from the search controls and no-results state', () => {
  assert.match(html, /window\.saveCurrentSearch=async\(\)=>/);
  assert.match(html, /api\('\/api\/me\/saved-searches',\{method:'POST'/);
  assert.match(html, /addEventListener\('click',saveCurrentSearch\)/);
  assert.match(html, /onclick="saveCurrentSearch\(\)">שמירת החיפוש וקבלת התראות/);
  assert.match(html, /כדי לשמור חיפוש ולקבל התראות, התחבר לחשבון/);
});


test('mobile layout includes viewport, RTL, safe-area, touch and reduced-motion safeguards', () => {
  assert.match(html, /<html lang="he" dir="rtl">/);
  assert.match(html, /<meta name="viewport" content="width=device-width,initial-scale=1">/);
  assert.match(html, /@media\(max-width:640px\)/);
  assert.match(html, /env\(safe-area-inset-bottom\)/);
  assert.match(html, /touch-action:manipulation/);
  assert.match(html, /prefers-reduced-motion:reduce/);
  assert.match(html, /100dvh/);
});


test('seller inventory clears stale bulk-selection feedback whenever search or filters change', () => {
  assert.match(html, /const resetSellerListingSelection=\(\)=>\{const master=document\.querySelector\('#sellerSelectVisible'\),count=document\.querySelector\('#sellerSelectedCount'\);if\(master\)master\.checked=false;window\.renderSellerListings\(window\.sellerListingData,statusLabel\);if\(count\)count\.textContent='לא נבחרו מודעות';syncBulkSelection\(\);\}/);
  assert.match(html, /sellerListingSearch'\)\.addEventListener\('input',resetSellerListingSelection\)/);
  assert.match(html, /sellerListingStatus'\)\.addEventListener\('change',resetSellerListingSelection\)/);
  assert.match(html, /sellerListingAge'\)\.addEventListener\('change',resetSellerListingSelection\)/);
});


test('seller bulk actions are enabled only for compatible selected listing statuses', () => {
  assert.match(html, /data-listing-status="\$\{esc\(x\.status\)\}"/);
  assert.match(html, /allPublished=statuses\.length>0&&statuses\.every\(status=>status==='published'\)/);
  assert.match(html, /allPaused=statuses\.length>0&&statuses\.every\(status=>status==='paused'\)/);
  assert.match(html, /allStatusable=statuses\.length>0&&statuses\.every\(status=>status==='published'\|\|status==='paused'\)/);
  assert.match(html, /if\(pause\)pause\.disabled=!allPublished/);
  assert.match(html, /if\(resume\)resume\.disabled=!allPaused/);
  assert.match(html, /if\(sold\)sold\.disabled=!allStatusable/);
  assert.match(html, /if\(setPrice\)setPrice\.disabled=!allPublished/);
  assert.match(html, /if\(discount\)discount\.disabled=!allPublished/);
  assert.match(html, /master\.indeterminate=visible\.some\(box=>box\.checked\)&&!master\.checked/);
});


test('seller inventory filter reset also re-evaluates disabled bulk controls', () => {
  assert.match(html, /if\(count\)count\.textContent='לא נבחרו מודעות';syncBulkSelection\(\);\};/);
  assert.match(html, /unavailable;\};syncBulkSelection\(\);/);
});
