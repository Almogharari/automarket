import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { webkit, devices } from 'playwright';

const root = process.cwd();
const temp = await mkdtemp(join(tmpdir(), 'automarket-webkit-'));
const port = 18787 + Math.floor(Math.random() * 1000);
const server = spawn(process.execPath, ['server.mjs'], {
  cwd: root,
  env: {
    ...process.env,
    NODE_ENV: 'development',
    PORT: String(port),
    ADMIN_TOKEN: 'webkit-test-admin-token',
    AUTOMARKET_DB: join(temp, 'automarket.sqlite'),
    AUTOMARKET_UPLOAD_DIR: join(temp, 'uploads')
  },
  stdio: 'ignore'
});
let browser;
try {
  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let i = 0; i < 80; i++) {
    try {
      const response = await fetch(base + '/api/health');
      if (response.ok) { ready = true; break; }
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  assert.ok(ready, 'AutoMarket server starts and health endpoint responds');
  browser = await webkit.launch({ headless: true });
  const errors = [];
  const context = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.locator('#q').waitFor({ state: 'visible' });
  const accessibility = await page.evaluate(() => {
    const visible = element => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden';
    const hasName = element => {
      const labelledBy = element.getAttribute('aria-labelledby');
      const referencedName = labelledBy && labelledBy.split(/\\s+/).some(id => document.getElementById(id)?.textContent.trim());
      return Boolean(element.getAttribute('aria-label')?.trim() || referencedName || element.getAttribute('title')?.trim() || element.labels?.length || element.textContent?.trim() || element.value?.trim());
    };
    const unnamedButtons = [...document.querySelectorAll('button')].filter(element => visible(element) && !hasName(element))
      .map(element => element.outerHTML.slice(0, 180));
    const unnamedFields = [...document.querySelectorAll('input:not([type="hidden"]),select,textarea')].filter(element => visible(element) && !hasName(element))
      .map(element => element.outerHTML.slice(0, 180));
    const unnamedDialogs = [...document.querySelectorAll('dialog,[role="dialog"]')].filter(element => !element.hasAttribute('aria-label') && !element.hasAttribute('aria-labelledby'))
      .map(element => element.id || element.tagName);
    const unnamedLinks = [...document.querySelectorAll('a[href]')].filter(element => visible(element) &&
      !(element.getAttribute('aria-label')?.trim() || element.getAttribute('aria-labelledby')?.split(/\\s+/).some(id => document.getElementById(id)?.textContent.trim()) ||
        element.getAttribute('title')?.trim() || element.textContent?.trim() ||
        [...element.querySelectorAll('img[alt],svg[aria-label],svg title')].some(node => (node.getAttribute('alt') || node.getAttribute('aria-label') || node.textContent)?.trim())))
      .map(element => element.outerHTML.slice(0, 180));
    const imagesWithoutAlt = [...document.querySelectorAll('img')].filter(element => !element.hasAttribute('alt'))
      .map(element => element.outerHTML.slice(0, 180));
    return {
      unnamedButtons, unnamedFields, unnamedDialogs, unnamedLinks, imagesWithoutAlt,
      pageTitle: document.title.trim(),
      mainLandmarks: document.querySelectorAll('main,[role="main"]').length
    };
  });
  assert.deepEqual(accessibility, {
    unnamedButtons: [], unnamedFields: [], unnamedDialogs: [], unnamedLinks: [], imagesWithoutAlt: [],
    pageTitle: 'AutoMarket — קונים רכב בראש שקט', mainLandmarks: 1
  }, `visible controls, links, images and page landmarks expose accessible names: ${JSON.stringify(accessibility)}`);
  const mobile = await page.evaluate(() => ({
    width: innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    overflow: [...document.querySelectorAll('body *')].map(el => { const r = el.getBoundingClientRect(); return { tag: el.tagName, id: el.id, className: typeof el.className === 'string' ? el.className.slice(0,100) : '', left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width) }; }).filter(x => x.right > innerWidth + 1 || x.left < -1).slice(0,30),
    scrollContainers: [...document.querySelectorAll('html,body,body *')].map(el => ({tag:el.tagName,id:el.id,className:typeof el.className==='string'?el.className.slice(0,100):'',clientWidth:el.clientWidth,scrollWidth:el.scrollWidth,overflowX:getComputedStyle(el).overflowX})).filter(x=>x.scrollWidth>x.clientWidth+1).slice(0,30),
    heroDescendants: (() => { const hero=document.querySelector('.hero'); if(!hero)return []; const hr=hero.getBoundingClientRect(); return [...hero.querySelectorAll('*')].map(el=>{const r=el.getBoundingClientRect();return {tag:el.tagName,id:el.id,className:typeof el.className==='string'?el.className.slice(0,70):'',left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),position:getComputedStyle(el).position};}).filter(x=>x.left<hr.left-1||x.right>hr.right+1).slice(0,30); })(),
    direction: document.documentElement.dir,
    language: document.documentElement.lang,
    viewport: document.querySelector('meta[name="viewport"]')?.content,
    search: (() => { const r = document.querySelector('#q').getBoundingClientRect(); return { left: r.left, right: r.right, width: r.width }; })(),
    header: (() => { const r = document.querySelector('.site-header').getBoundingClientRect(); return { left: r.left, right: r.right }; })()
  }));
  assert.equal(mobile.direction, 'rtl', 'mobile document remains RTL');
  assert.equal(mobile.language, 'he', 'mobile document language remains Hebrew');
  assert.match(mobile.viewport, /width=device-width/);
  assert.ok(mobile.scrollWidth <= mobile.width + 1, `iPhone WebKit has no horizontal overflow: ${JSON.stringify(mobile)}`);
  assert.ok(mobile.search.width > 0 && mobile.search.left >= -1 && mobile.search.right <= mobile.width + 1,
    'mobile search field stays within the viewport');
  await page.locator('#q').fill('Toyota');
  assert.equal(await page.locator('#q').inputValue(), 'Toyota', 'mobile search field accepts text');
  await page.locator('#search').click();
  await page.waitForFunction(() => new URL(location.href).searchParams.get('q') === 'Toyota');
  assert.equal(new URL(page.url()).searchParams.get('q'), 'Toyota', 'hero search is reflected in a shareable URL');

  await page.locator('#toggleFilters').click();
  await page.locator('#filterMinPrice').waitFor({ state: 'visible' });
  await page.locator('#filterMinPrice').fill('80000');
  await page.locator('#filterMaxPrice').fill('50000');
  await page.locator('#applyFilters').click();
  await page.locator('#searchValidation').waitFor({ state: 'visible' });
  assert.match(await page.locator('#searchValidation').textContent(), /הערך המינימלי לא יכול להיות גדול/);
  assert.equal(new URL(page.url()).searchParams.get('q'), 'Toyota', 'invalid filter ranges do not replace the current search URL');

  await page.locator('#clearFilters').click();
  await page.waitForFunction(() => !new URL(location.href).searchParams.has('q') && !new URL(location.href).searchParams.has('maxPrice'));
  await page.locator('[data-filter="budget"]').click();
  await page.waitForFunction(() => new URL(location.href).searchParams.get('maxPrice') === '50000');
  assert.equal(await page.locator('#filterMaxPrice').inputValue(), '50000', 'budget shortcut applies its matching filter');
  assert.equal(await page.locator('[data-filter="budget"]').getAttribute('class').then(value => value.includes('active')), true, 'budget shortcut exposes its active state');
  await page.locator('[data-filter="budget"]').click();
  await page.waitForFunction(() => !new URL(location.href).searchParams.has('maxPrice'));

  await page.locator('.v350-category[data-query="SUV"]').click();
  await page.waitForFunction(() => new URL(location.href).searchParams.get('bodyType') === 'SUV');
  assert.equal(await page.locator('#filterBodyType').inputValue(), 'SUV', 'vehicle category shortcut applies the real body-type filter');
  assert.equal(await page.locator('.v350-category[data-query="SUV"]').getAttribute('aria-pressed'), 'true', 'selected category is announced as pressed');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#q').waitFor({ state: 'visible' });
  assert.equal(await page.locator('#filterBodyType').inputValue(), 'SUV', 'shareable search filters are restored after reload');

  await page.setViewportSize({ width: 320, height: 740 });
  await page.waitForTimeout(100);
  const narrow = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
  assert.ok(narrow.scrollWidth <= narrow.width + 1, `320px viewport has no horizontal overflow: ${JSON.stringify(narrow)}`);

  // Full seller publication journey: real browser form, quality confirmation and photo retry.
  const registerButton = page.locator('#showRegister');
  await registerButton.click();
  await page.locator('#authFields input[name="name"]').fill('WebKit Seller');
  const sellerEmail = `webkit-seller-${Date.now()}@example.test`;
  await page.locator('#authFields input[name="email"]').fill(sellerEmail);
  await page.locator('#authFields input[name="phone"]').fill('0501234567');
  await page.locator('#authFields input[name="password"]').fill('WebKitPass123!');
  await page.locator('#authForm button[type="submit"]').click();
  await page.locator('#accountArea').waitFor({ state: 'visible', timeout: 10000 });
  assert.match(await page.locator('#authTitle').textContent(), /WebKit Seller/, 'seller registration completes in the browser');

  await page.locator('#publish').scrollIntoViewIfNeeded();
  await page.locator('#listing').waitFor({ state: 'visible' });
  await page.locator('.publish-step[data-step="1"] .wizard-next').click();
  assert.equal(await page.locator('#wizardStepLabel').textContent(), 'שלב 1 מתוך 3 · פרטי הרכב',
    'required vehicle fields prevent moving past the first wizard step');

  const listing = page.locator('#listing');
  for (const [name, value] of Object.entries({
    make: 'Toyota', model: 'Corolla', year: '2022', price: '99000',
    mileage: '24000', owners: '1', city: 'חיפה', phone: '0501234567'
  })) await listing.locator(`[name="${name}"]`).fill(value);
  const firstStepValidity = await listing.locator('.publish-step[data-step="1"] [required]').evaluateAll(fields =>
    fields.filter(field => !field.checkValidity()).map(field => ({
      name: field.name, value: field.value, message: field.validationMessage,
      pattern: field.getAttribute('pattern'), validity: {
        valueMissing: field.validity.valueMissing, typeMismatch: field.validity.typeMismatch,
        patternMismatch: field.validity.patternMismatch, rangeUnderflow: field.validity.rangeUnderflow,
        rangeOverflow: field.validity.rangeOverflow, tooShort: field.validity.tooShort
      }
    }))
  );
  assert.deepEqual(firstStepValidity, [], `all required vehicle fields are valid before advancing: ${JSON.stringify(firstStepValidity)}`);
  await page.locator('.publish-step[data-step="1"] .wizard-next').click();
  assert.equal(await page.locator('#wizardStepLabel').textContent(), 'שלב 2 מתוך 3 · מצב הרכב',
    'valid vehicle details advance to the condition step');
  await listing.locator('[name="accident_history"]').selectOption('none');
  await listing.locator('[name="service_history"]').selectOption('documented');
  await page.locator('.publish-step[data-step="2"] .wizard-next').click();
  assert.equal(await page.locator('#wizardStepLabel').textContent(), 'שלב 3 מתוך 3 · תיאור ופרסום',
    'condition details advance to the final publication step');
  await listing.locator('[name="description"]').fill('רכב שמור עם תיעוד טיפולים מלא, נסיעה נעימה וללא תקלות ידועות לפי הצהרת המוכר.');

  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2cAAAAASUVORK5CYII=', 'base64');
  await page.locator('#listingPhotos').setInputFiles({ name: 'vehicle.png', mimeType: 'image/png', buffer: png });
  await page.locator('#listingPhotoPreview img').waitFor({ state: 'attached' });
  assert.match(await page.locator('#listingPhotoStatus').textContent(), /1 מתוך 6 תמונות נבחרו/,
    'selected photo is previewed before submission');
  assert.match(await page.locator('#previewVehicleTitle').textContent(), /Toyota Corolla/,
    'live listing preview reflects the entered vehicle');

  let firstPhotoAttempt = true;
  await page.route('**/api/me/listings/*/images', async route => {
    if (firstPhotoAttempt && route.request().method() === 'POST') {
      firstPhotoAttempt = false;
      await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'temporary upload failure' }) });
      return;
    }
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 'webkit-photo-retry', status: 'pending_review' }) });
  });
  await page.locator('.wizard-submit').click();
  await page.locator('#confirmListingSubmission').waitFor({ state: 'visible', timeout: 10000 });
  assert.match(await page.locator('#qualityNotice').textContent(), /בדוק את פרטי המודעה/,
    'quality review is shown before a listing is submitted');
  const listingCreateResponsePromise = page.waitForResponse(response =>
    response.url().endsWith('/api/listings') && response.request().method() === 'POST', { timeout: 15000 });
  await page.locator('#confirmListingSubmission').click();
  const listingCreateResponse = await listingCreateResponsePromise;
  const listingCreateData = await listingCreateResponse.json().catch(() => ({}));
  assert.equal(listingCreateResponse.status(), 201,
    `confirmed listing is accepted by the server: ${JSON.stringify(listingCreateData)}`);
  await page.locator('#postPublishActions').waitFor({ state: 'visible', timeout: 10000 });
  await page.locator('#postPublishStatus button').waitFor({ state: 'visible', timeout: 10000 });
  assert.match(await page.locator('#notice').textContent(), /המודעה התקבלה וממתינה לבדיקה/,
    'confirmed listing is submitted and queued for review');
  await page.locator('#postPublishStatus button').click();
  await page.waitForFunction(() => document.querySelector('#postPublishStatus')?.textContent.includes('כל 1 התמונות הועלו בהצלחה'), null, { timeout: 10000 });
  assert.equal(firstPhotoAttempt, false, 'the simulated first upload failure was exercised and the retry succeeded');
  await page.unroute('**/api/me/listings/*/images');

  // Buyer-to-seller contact journey: publish the pending listing, send a real inquiry,
  // then verify buyer history, seller inbox and seller notification through authenticated APIs.
  const sellerListingsResponse = await page.evaluate(async () => {
    const response = await fetch('/api/me/listings');
    return { status: response.status, data: await response.json() };
  });
  assert.equal(sellerListingsResponse.status, 200, 'seller can load their own inventory after publication');
  const pendingListing = sellerListingsResponse.data.items.find(item => item.status === 'pending_review' && item.make === 'Toyota' && item.model === 'Corolla');
  assert.ok(pendingListing?.id, 'newly submitted Toyota Corolla listing is available for moderation');

  // Exercise the real administrator panel in WebKit, not only its backing API.
  await page.locator('.admin-tools > summary').click();
  await page.locator('#adminToken').fill('incorrect-admin-token');
  await page.locator('#loadPending').click();
  await page.waitForFunction(() => document.querySelector('#adminResults')?.textContent.includes('אין הרשאה או שמפתח הניהול שגוי'));
  assert.match(await page.locator('#adminResults').textContent(), /אין הרשאה או שמפתח הניהול שגוי/,
    'admin panel displays a clear authorization error for an invalid key');
  await page.locator('#adminToken').fill('webkit-test-admin-token');
  await page.locator('#loadPending').click();
  const pendingCard = page.locator('#adminResults .item').filter({ hasText: 'Toyota Corolla' }).first();
  await pendingCard.waitFor({ state: 'visible', timeout: 10000 });
  await pendingCard.locator('button[onclick*="reviewListing"][onclick*="publish"]').click();
  await page.waitForFunction(() => document.querySelector('#adminResults')?.textContent.includes('אין מודעות שממתינות לבדיקה.'), null, { timeout: 10000 });
  const publishedByAdminUi = await fetch(base + '/api/listings/' + encodeURIComponent(pendingListing.id));
  assert.equal(publishedByAdminUi.status, 200, 'admin panel approval publishes the pending listing');
  // Submit a real seller package request, approve it through the admin panel, and verify persisted quotas.
  const planRequest = await page.evaluate(async () => {
    const response = await fetch('/api/me/plan-request', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ plan: 'premium' })
    });
    return { status: response.status, data: await response.json() };
  });
  assert.equal(planRequest.status, 201, 'seller can submit a Premium package request');
  await page.locator('#loadPlanRequests').click();
  const planCard = page.locator('#adminResults .item').filter({ hasText: 'WebKit Seller' }).first();
  await planCard.waitFor({ state: 'visible', timeout: 10000 });
  await planCard.locator('button[onclick*="reviewPlanRequest"][onclick*="approve"]').click();
  await page.waitForFunction(() => document.querySelector('#adminResults')?.textContent.includes('אין בקשות חבילה שממתינות לבדיקה.'), null, { timeout: 10000 });
  await page.waitForFunction(() => document.querySelector('#toastRegion')?.textContent.includes('החבילה עודכנה בהצלחה.'), null, { timeout: 10000 });
  const sellerPlan = await page.evaluate(async () => {
    const response = await fetch('/api/me/plan');
    return { status: response.status, data: await response.json() };
  });
  assert.equal(sellerPlan.status, 200, 'seller can read the newly approved package');
  assert.equal(sellerPlan.data.plan, 'premium', 'admin UI approval updates the seller package');
  assert.equal(sellerPlan.data.limit, 50, 'approved Premium package exposes the 50-listing quota');
  assert.equal(sellerPlan.data.seat_limit, 10, 'approved Premium package exposes the 10-user quota');
  assert.deepEqual(errors, [], 'admin queues, report resolution and package approval produce no uncaught browser errors');

  const buyerContext = await browser.newContext({ ...devices['iPhone 13'] });
  const buyerPage = await buyerContext.newPage();
  const auditBuyerSurface = async surface => {
    const findings = await buyerPage.evaluate(() => {
      const visible = element => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden';
      const labelled = element => {
        const ids = (element.getAttribute('aria-labelledby') || '').split(/\\s+/).filter(Boolean);
        const referenced = ids.some(id => document.getElementById(id)?.textContent.trim());
        return Boolean(element.getAttribute('aria-label')?.trim() || referenced ||
          element.getAttribute('title')?.trim() || element.labels?.length || element.textContent?.trim());
      };
      const unnamed = selector => [...document.querySelectorAll(selector)]
        .filter(element => visible(element) && !labelled(element))
        .map(element => element.outerHTML.slice(0, 180));
      return {
        buttons: unnamed('button'),
        fields: unnamed('input:not([type="hidden"]),select,textarea'),
        links: unnamed('a[href]'),
        dialogs: [...document.querySelectorAll('dialog,[role="dialog"]')]
          .filter(element => !element.getAttribute('aria-label')?.trim() &&
            !(element.getAttribute('aria-labelledby') || '').split(/\\s+/).some(id => document.getElementById(id)?.textContent.trim()))
          .map(element => element.id || element.tagName),
        imagesWithoutAlt: [...document.querySelectorAll('img:not([alt])')].map(element => element.outerHTML.slice(0, 180))
      };
    });
    assert.deepEqual(findings, { buttons: [], fields: [], links: [], dialogs: [], imagesWithoutAlt: [] },
      `buyer ${surface} exposes accessible names for dynamic controls and media: ${JSON.stringify(findings)}`);
  };
  buyerPage.on('pageerror', error => errors.push(error.message));
  await buyerPage.goto(base, { waitUntil: 'domcontentloaded' });
  await buyerPage.locator('#showRegister').click();
  await buyerPage.locator('#authFields input[name="name"]').fill('WebKit Buyer');
  await buyerPage.locator('#authFields input[name="email"]').fill(`webkit-buyer-${Date.now()}@example.test`);
  await buyerPage.locator('#authFields input[name="phone"]').fill('0509876543');
  await buyerPage.locator('#authFields input[name="password"]').fill('WebKitBuyer123!');
  await buyerPage.locator('#authForm button[type="submit"]').click();
  await buyerPage.locator('#accountArea').waitFor({ state: 'visible', timeout: 10000 });
  // Exercise the inspection-center finder through the actual buyer listing-detail UI.
  await buyerPage.route('**/api/inspection-centers?*', async route => {
    const url = new URL(route.request().url());
    assert.equal(url.searchParams.get('location'), 'חיפה', 'inspection search sends the selected locality');
    assert.equal(url.searchParams.get('radius'), '25', 'inspection search sends the selected radius');
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        location: 'חיפה',
        radius_km: 25,
        items: [{
          id: 'osm-node-123', name: 'מכון בדיקה לדוגמה', address: 'רחוב הרכב 1', city: 'חיפה',
          distance_km: 3.2, inspection_service: 'dedicated_facility', operator: 'מפעיל לדוגמה',
          brand: null, opening_hours: '08:00-17:00', phone: '04-1234567',
          map_url: 'https://www.openstreetmap.org/?mlat=32.8&mlon=34.9#map=17/32.8/34.9',
          website: 'https://example.test/', source_url: 'https://www.openstreetmap.org/node/123'
        }],
        notice: 'המאגר עשוי להיות חלקי.',
        source: { name: 'OpenStreetMap', attribution: '© OpenStreetMap contributors' },
        maps_search_url: 'https://www.google.com/maps/search/?api=1&query=inspection'
      })
    });
  });
  const inspectionListingButton = buyerPage.locator('.card-actions button[onclick*="showListingDetails"]').first();
  await inspectionListingButton.waitFor({ state: 'visible', timeout: 10000 });
  await inspectionListingButton.click();
  await buyerPage.locator('#inspectionLocation').waitFor({ state: 'visible', timeout: 10000 });
  await buyerPage.locator('#inspectionLocation').fill('חיפה');
  const inspectionResponsePromise = buyerPage.waitForResponse(response =>
    response.url().includes('/api/inspection-centers?') && response.request().method() === 'GET');
  await buyerPage.locator('#detailInspection button[onclick="findInspectionCenters()"]').click();
  const inspectionResponse = await inspectionResponsePromise;
  assert.equal(inspectionResponse.status(), 200, 'buyer inspection finder receives a successful search response');
  const inspectionResult = buyerPage.locator('#inspectionResults .item').first();
  await inspectionResult.waitFor({ state: 'visible', timeout: 10000 });
  await auditBuyerSurface('inspection-center dialog');
  assert.match(await inspectionResult.textContent(), /מכון בדיקה לדוגמה/, 'inspection results render the returned center name');
  assert.match(await inspectionResult.textContent(), /3\.2 ק״מ/, 'inspection results display the returned distance');
  assert.equal(await inspectionResult.locator('a').filter({ hasText: 'ניווט' }).getAttribute('href'),
    'https://www.openstreetmap.org/?mlat=32.8&mlon=34.9#map=17/32.8/34.9',
    'inspection result exposes its validated map navigation link');
  assert.match(await buyerPage.locator('#inspectionResults').textContent(), /OpenStreetMap contributors/,
    'inspection finder displays source attribution and completeness notice');
  await buyerPage.unroute('**/api/inspection-centers?*');
  await buyerPage.locator('#listingDialog button[aria-label="סגירת פרטי הרכב"]').click();
  // Buyer saved-search and favorite-price-target journey through the actual UI.
  await buyerPage.locator('#q').fill('Toyota');
  await buyerPage.locator('#toggleFilters').click();
  await buyerPage.locator('#filterCity').waitFor({ state: 'visible', timeout: 10000 });
  await buyerPage.locator('#filterCity').fill('חיפה');
  await buyerPage.locator('#applyFilters').click();
  await buyerPage.waitForFunction(() => new URL(location.href).searchParams.get('q') === 'Toyota' && new URL(location.href).searchParams.get('city') === 'חיפה');
  assert.match(await buyerPage.evaluate(() => currentSearchParams().toString()), /q=Toyota.*city=%D7%97%D7%99%D7%A4%D7%94|city=%D7%97%D7%99%D7%A4%D7%94.*q=Toyota/,
    'the active buyer search retains its query and city before saving');
  // Applying filters collapses the advanced panel on mobile; reopen it before clicking Save.
  await buyerPage.locator('#toggleFilters').click();
  await buyerPage.locator('#saveSearch').waitFor({ state: 'visible', timeout: 10000 });
  await buyerPage.waitForFunction(() => Boolean(currentUser), null, { timeout: 10000 });
  const savedSearchPreconditions = await buyerPage.evaluate(() => ({
    authenticated: Boolean(currentUser),
    validFilters: validateSearchFilters(),
    saveButtonEnabled: !document.querySelector('#saveSearch')?.disabled
  }));
  assert.deepEqual(savedSearchPreconditions, { authenticated: true, validFilters: true, saveButtonEnabled: true },
    'buyer is authenticated and has valid active filters before saving');
  buyerPage.once('dialog', async dialog => {
    assert.equal(dialog.type(), 'prompt', 'saving a search asks the buyer to name it');
    await dialog.accept('Toyota בחיפה');
  });
  const createSavedSearchResponse = buyerPage.waitForResponse(response =>
    response.url().includes('/api/me/saved-searches') && response.request().method() === 'POST');
  await buyerPage.locator('#saveSearch').click();
  assert.equal((await createSavedSearchResponse).status(), 201,
    'buyer can save the active search by clicking the visible save-search control');
  const savedSearchListAfterCreate = await buyerPage.evaluate(async () => {
    const response = await fetch('/api/me/saved-searches');
    return { status: response.status, data: await response.json() };
  });
  assert.equal(savedSearchListAfterCreate.status, 200, 'authenticated buyer can retrieve saved searches after saving');
  const savedSearchCreated = savedSearchListAfterCreate.data.items.find(item => item.name === 'Toyota בחיפה');
  assert.ok(savedSearchCreated?.id, 'the real saved-search action creates a persisted search with a stable ID');
  await buyerPage.locator('.account-secondary summary').click();
  await buyerPage.locator('#mySavedSearches').click();
  const savedSearchCard = buyerPage.locator(`[data-saved-card="${savedSearchCreated.id}"]`);
  await savedSearchCard.waitFor({ state: 'visible', timeout: 10000 });
  await auditBuyerSurface('saved-search panel');
  assert.match(await savedSearchCard.textContent(), /Toyota בחיפה/);
  assert.match(await savedSearchCard.textContent(), /התראות פעילות/);

  const pauseSearchPromise = buyerPage.waitForResponse(response =>
    response.url().includes('/api/me/saved-searches/' + savedSearchCreated.id) && response.request().method() === 'PATCH');
  await savedSearchCard.locator('[data-saved-action="alerts"]').click();
  assert.equal((await pauseSearchPromise).status(), 200, 'buyer can pause saved-search alerts from the saved-search card');
  await buyerPage.waitForFunction(id => document.querySelector(`[data-saved-card="${CSS.escape(id)}"]`)?.textContent.includes('התראות מושהות'), savedSearchCreated.id);
  const resumeCard = buyerPage.locator(`[data-saved-card="${savedSearchCreated.id}"]`);
  const resumeSearchPromise = buyerPage.waitForResponse(response =>
    response.url().includes('/api/me/saved-searches/' + savedSearchCreated.id) && response.request().method() === 'PATCH');
  await resumeCard.locator('[data-saved-action="alerts"]').click();
  assert.equal((await resumeSearchPromise).status(), 200, 'buyer can resume saved-search alerts');
  await buyerPage.waitForFunction(id => document.querySelector(`[data-saved-card="${CSS.escape(id)}"]`)?.textContent.includes('התראות פעילות'), savedSearchCreated.id);

  const renameCard = buyerPage.locator(`[data-saved-card="${savedSearchCreated.id}"]`);
  await buyerPage.evaluate(() => { window.prompt = () => 'Toyota חיפה מעודכן'; });
  const renamePromise = buyerPage.waitForResponse(response =>
    response.url().includes('/api/me/saved-searches/' + savedSearchCreated.id) && response.request().method() === 'PATCH');
  await renameCard.locator('[data-saved-action="rename"]').click();
  assert.equal((await renamePromise).status(), 200, 'buyer can rename a saved search through its visible card control');
  await buyerPage.waitForFunction(id => document.querySelector(`[data-saved-card="${CSS.escape(id)}"]`)?.textContent.includes('Toyota חיפה מעודכן'), savedSearchCreated.id);

  const applyCard = buyerPage.locator(`[data-saved-card="${savedSearchCreated.id}"]`);
  const appliedListingsResponse = buyerPage.waitForResponse(response => {
    const url = new URL(response.url());
    return url.pathname === '/api/listings' && url.searchParams.get('q') === 'Toyota' &&
      url.searchParams.get('city') === 'חיפה' && response.request().method() === 'GET';
  });
  await applyCard.locator('[data-saved-action="apply"]').click();
  const appliedListings = await appliedListingsResponse;
  assert.equal(appliedListings.status(), 200, 'applying a saved search triggers a successful public listings request with the saved filters');
  const appliedListingsPayload = await appliedListings.json();
  assert.ok(Array.isArray(appliedListingsPayload.items), 'saved-search application receives a structured listings result');
  await buyerPage.waitForFunction(() => new URL(location.href).searchParams.get('q') === 'Toyota' && new URL(location.href).searchParams.get('city') === 'חיפה');
  assert.equal(await buyerPage.locator('#q').inputValue(), 'Toyota', 'saved search restores its free-text query');
  assert.equal(await buyerPage.locator('#filterCity').inputValue(), 'חיפה', 'saved search restores its city filter');

  if (await buyerPage.locator('#filterCity').isHidden()) await buyerPage.locator('#toggleFilters').click();
  await buyerPage.locator('#filterCity').waitFor({ state: 'visible', timeout: 10000 });
  await buyerPage.locator('#filterCity').fill('תל אביב');
  await buyerPage.evaluate(() => { window.confirm = () => true; });
  const updateSavedSearchPromise = buyerPage.waitForResponse(response =>
    response.url().includes('/api/me/saved-searches/' + savedSearchCreated.id) && response.request().method() === 'PATCH');
  await buyerPage.locator(`[data-saved-card="${savedSearchCreated.id}"] [data-saved-action="update"]`).click();
  assert.equal((await updateSavedSearchPromise).status(), 200, 'buyer can update saved-search filters through its visible card control');
  await buyerPage.waitForFunction(id => document.querySelector(`[data-saved-card="${CSS.escape(id)}"]`)?.textContent.includes('תל אביב'), savedSearchCreated.id);
  const deleteSavedSearchPromise = buyerPage.waitForResponse(response =>
    response.url().includes('/api/me/saved-searches/' + savedSearchCreated.id) && response.request().method() === 'DELETE');
  await buyerPage.locator(`[data-saved-card="${savedSearchCreated.id}"] [data-saved-action="delete"]`).click();
  assert.equal((await deleteSavedSearchPromise).status(), 200, 'buyer can delete a saved search through its visible card control');
  await buyerPage.waitForFunction(id => !document.querySelector(`[data-saved-card="${CSS.escape(id)}"]`), savedSearchCreated.id);

  // Exercise listing reports through the visible buyer control, including prompt cancellation.
  // Restore the native prompt after the saved-search rename test temporarily stubs it.
  await buyerPage.evaluate(() => { delete window.prompt; });
  await buyerPage.locator('#clearFilters').click();
  await buyerPage.locator('#q').fill('Toyota Corolla');
  await buyerPage.locator('#search').click();
  const reportButton = buyerPage.locator('#cars').locator(`button[onclick="reportListing('${pendingListing.id}')"]`);
  await reportButton.waitFor({ state: 'visible', timeout: 10000 });
  let canceledReportRequests = 0;
  const countCanceledReport = request => {
    if (request.url().includes('/api/listings/report') && request.method() === 'POST') canceledReportRequests++;
  };
  buyerPage.on('request', countCanceledReport);
  buyerPage.once('dialog', async dialog => {
    assert.equal(dialog.type(), 'prompt', 'report action first asks for a reason');
    await dialog.dismiss();
  });
  await reportButton.click();
  assert.equal(canceledReportRequests, 0, 'canceling the report-reason prompt must not submit the first reason accidentally');
  buyerPage.off('request', countCanceledReport);
  const reportDialogs = [];
  const handleReportDialogs = async dialog => {
    reportDialogs.push(dialog.type());
    if (dialog.type() === 'prompt') {
      const promptIndex = reportDialogs.filter(type => type === 'prompt').length;
      await dialog.accept(promptIndex === 1 ? '1' : '');
    } else {
      await dialog.accept();
    }
  };
  buyerPage.on('dialog', handleReportDialogs);
  const createdReportResponse = buyerPage.waitForResponse(response =>
    response.url().includes('/api/listings/report') && response.request().method() === 'POST');
  await reportButton.click();
  const createdReport = await createdReportResponse;
  assert.equal(createdReport.status(), 201, 'authenticated buyer can submit a report through the visible listing control');
  const createdReportPayload = await createdReport.json();
  assert.deepEqual(reportDialogs, ['prompt', 'prompt', 'alert'], 'report flow asks for a reason and optional details, then confirms submission');
  buyerPage.off('dialog', handleReportDialogs);
  await page.locator('#loadReports').click();
  const reportCard = page.locator('#adminResults .item').filter({ hasText: 'פרטים שגויים' }).first();
  await reportCard.waitFor({ state: 'visible', timeout: 10000 });
  await reportCard.locator('button[onclick*="resolveReport"][onclick*="resolved"]').click();
  await page.waitForFunction(() => document.querySelector('#adminResults')?.textContent.includes('אין דיווחים פתוחים.'), null, { timeout: 10000 });
  await page.waitForFunction(() => document.querySelector('#toastRegion')?.textContent.includes('הדיווח סומן כטופל.'), null, { timeout: 10000 });
  const reportQueueAfterResolution = await fetch(base + '/api/admin/reports', {
    headers: { 'x-admin-token': 'webkit-test-admin-token' }
  });
  assert.equal(reportQueueAfterResolution.status, 200);
  const resolvedReportData = await reportQueueAfterResolution.json();
  assert.equal(resolvedReportData.items.some(item => item.id === createdReportPayload.id), false);


  await buyerPage.locator('#clearFilters').click();
  await buyerPage.locator('#q').fill('Toyota Corolla');
  await buyerPage.locator('#search').click();
  await buyerPage.waitForFunction(id => Boolean(document.querySelector('#msg-' + CSS.escape(id))), pendingListing.id, { timeout: 10000 });
  const buyerMessage = buyerPage.locator('#cars').locator('#msg-' + pendingListing.id);
  const buyerInquiryButton = buyerPage.locator('#cars').locator(`button[onclick="sendInquiry('${pendingListing.id}')"]`);
  const buyerSentNotice = buyerPage.locator('#cars').locator('#sent-' + pendingListing.id);
  await buyerMessage.fill('היי');
  await buyerInquiryButton.click();
  assert.match(await buyerSentNotice.textContent(), /5 עד 1,000 תווים/,
    'buyer-facing form blocks messages that are too short');
  await buyerMessage.fill('שלום, אשמח לקבל פרטים נוספים ולתאם שיחה לגבי הרכב.');
  await buyerInquiryButton.click();
  await buyerPage.waitForFunction(id => document.querySelector('#sent-' + CSS.escape(id))?.textContent.includes('הפנייה נשלחה למוכר'), pendingListing.id, { timeout: 10000 });
  // Save the same live listing to buyer favorites and set a personal target price.
  const favoriteResponsePromise = buyerPage.waitForResponse(response =>
    response.url().includes('/api/me/favorites') && response.request().method() === 'POST');
  const pendingListingCard = buyerPage.locator('#cars article.car').filter({ hasText: 'Toyota Corolla' }).first();
  await pendingListingCard.waitFor({ state: 'visible', timeout: 10000 });
  const saveFavoriteButton = pendingListingCard.locator('button.card-favorite[aria-label="שמירה במועדפים"]');
  await saveFavoriteButton.click();
  const favoriteResponse = await favoriteResponsePromise;
  assert.equal(favoriteResponse.status(), 201, 'buyer can save a listing to favorites');
  if (!(await buyerPage.locator('.account-secondary').evaluate(details => details.open))) {
    await buyerPage.locator('.account-secondary summary').click();
  }
  await buyerPage.locator('#myFavorites').click();
  const favoriteCard = buyerPage.locator(`[data-favorite="${pendingListing.id}"]`);
  await favoriteCard.waitFor({ state: 'visible', timeout: 10000 });
  await auditBuyerSurface('favorites panel');
  await favoriteCard.locator('.favorite-target-price').fill('95000');
  const targetPricePromise = buyerPage.waitForResponse(response =>
    response.url().includes('/api/me/favorites/' + pendingListing.id) && response.request().method() === 'PATCH');
  await favoriteCard.locator('.favorite-save').click();
  assert.equal((await targetPricePromise).status(), 200, 'buyer can save a personal target price in the favorites panel');
  const savedFavoriteState = await buyerPage.evaluate(async id => {
    const response = await fetch('/api/me/favorites');
    const data = await response.json();
    return data.items.find(item => item.id === id);
  }, pendingListing.id);
  assert.equal(savedFavoriteState.target_price, 95000, 'personal target price is persisted on the saved listing');

  await buyerPage.locator('#myNotifications').click();
  const priceDropPreference = buyerPage.locator('[data-pref="price_drops"]');
  const disablePriceAlertsPromise = buyerPage.waitForResponse(response =>
    response.url().includes('/api/me/notification-preferences') && response.request().method() === 'PATCH');
  await priceDropPreference.uncheck();
  assert.equal((await disablePriceAlertsPromise).status(), 200, 'buyer can pause price-drop notifications from the notification center');
  const enablePriceAlertsPromise = buyerPage.waitForResponse(response =>
    response.url().includes('/api/me/notification-preferences') && response.request().method() === 'PATCH');
  await priceDropPreference.check();
  assert.equal((await enablePriceAlertsPromise).status(), 200, 'buyer can re-enable price-drop notifications');
  await buyerPage.waitForFunction(() => document.querySelector('#notificationPreferenceStatus')?.textContent.includes('העדפות ההתראות נשמרו'));
  // Seller price reduction must reach the buyer who saved the listing and crossed their target price.
  const sellerPriceDropJourney = await page.evaluate(async id => {
    const currentResponse = await fetch('/api/listings/' + id);
    const currentPayload = await currentResponse.json();
    const current = currentPayload.item || currentPayload;
    const response = await fetch('/api/me/listings/bulk-price', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ids: [id], mode: 'set', amount: 90000 })
    });
    return { status: response.status, data: await response.json(), previousPrice: current.price };
  }, pendingListing.id);
  assert.equal(sellerPriceDropJourney.status, 200, 'seller can publish a price reduction through the authorized bulk-price endpoint');
  assert.ok(sellerPriceDropJourney.previousPrice > 95000, 'the test listing price begins above the buyer target price');
  assert.equal(sellerPriceDropJourney.data.notified, 1, 'price reduction sends one target-price notification to the saved buyer');
  const buyerPriceNotice = await buyerPage.evaluate(async id => {
    const response = await fetch('/api/me/notifications?limit=100');
    const data = await response.json();
    return data.items.filter(item => item.listing_id === id && item.type === 'target_price_reached');
  }, pendingListing.id);
  assert.equal(buyerPriceNotice.length, 1, 'buyer receives exactly one notification when the seller crosses the saved target price');
  assert.equal(buyerPriceNotice[0].old_price, sellerPriceDropJourney.previousPrice);
  assert.equal(buyerPriceNotice[0].new_price, 90000);
  assert.match(buyerPriceNotice[0].message, /מחיר היעד האישי שלך/);
  // Refresh the already-open notification center after the seller creates the alert.
  await buyerPage.locator('#myNotifications').click();
  const buyerNoticeReadStatesBefore = await buyerPage.evaluate(async () => {
    const response = await fetch('/api/me/notifications?limit=100');
    const data = await response.json();
    return Object.fromEntries(data.items.map(item => [item.id, item.read_at || null]));
  });
  const targetPriceNoticeCard = buyerPage.locator('[data-notification-id="' + buyerPriceNotice[0].id + '"]');
  await targetPriceNoticeCard.waitFor({ state: 'visible', timeout: 10000 });
  await targetPriceNoticeCard.locator('.notification-action').click();
  const targetFavoriteCard = buyerPage.locator('[data-favorite="' + pendingListing.id + '"]');
  await targetFavoriteCard.waitFor({ state: 'visible', timeout: 10000 });
  await buyerPage.waitForFunction(id => {
    const card = document.querySelector('.buyer-favorite-card[data-favorite="' + CSS.escape(id) + '"]');
    return document.activeElement === card && card?.classList.contains('notification-target-highlight');
  }, pendingListing.id, { timeout: 10000 });
  assert.match(await targetFavoriteCard.textContent(), /90,000/, 'opening the price alert shows the saved vehicle with its reduced current price');
  const buyerNoticeReadStatesAfter = await buyerPage.evaluate(async () => {
    const response = await fetch('/api/me/notifications?limit=100');
    const data = await response.json();
    return Object.fromEntries(data.items.map(item => [item.id, item.read_at || null]));
  });
  assert.ok(buyerNoticeReadStatesAfter[buyerPriceNotice[0].id], 'opening a price notification marks that notification as read');
  for (const [id, readAt] of Object.entries(buyerNoticeReadStatesBefore)) {
    if (id !== buyerPriceNotice[0].id) assert.equal(buyerNoticeReadStatesAfter[id], readAt, 'opening one price notification leaves every other notification read state unchanged');
  }
  const repeatedPriceSet = await page.evaluate(async id => {
    const response = await fetch('/api/me/listings/bulk-price', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ids: [id], mode: 'set', amount: 90000 })
    });
    return { status: response.status, data: await response.json() };
  }, pendingListing.id);
  assert.equal(repeatedPriceSet.status, 200, 'repeating the current listing price is safely accepted');
  assert.equal(repeatedPriceSet.data.notified, 0, 'repeating the same price does not create another price-drop notification');
  const targetPriceNoticeCountAfterRepeat = await buyerPage.evaluate(async id => {
    const response = await fetch('/api/me/notifications?limit=100');
    const data = await response.json();
    return data.items.filter(item => item.listing_id === id && item.type === 'target_price_reached').length;
  }, pendingListing.id);
  assert.equal(targetPriceNoticeCountAfterRepeat, 1, 'the buyer keeps exactly one target-price notification after a repeated unchanged price');



  const buyerHistory = await buyerPage.evaluate(async () => {
    const response = await fetch('/api/me/sent-inquiries');
    return { status: response.status, data: await response.json() };
  });
  assert.equal(buyerHistory.status, 200, 'buyer can retrieve their own sent inquiries');
  assert.ok(buyerHistory.data.items.some(item => item.listing_id === pendingListing.id && item.seller_status === 'new'),
    'submitted inquiry appears in buyer sent-inquiry history with new status');

  const sellerInbox = await page.evaluate(async () => {
    const [inquiriesResponse, notificationsResponse] = await Promise.all([
      fetch('/api/me/inquiries'), fetch('/api/me/notifications')
    ]);
    return {
      inquiriesStatus: inquiriesResponse.status, inquiries: await inquiriesResponse.json(),
      notificationsStatus: notificationsResponse.status, notifications: await notificationsResponse.json()
    };
  });
  assert.equal(sellerInbox.inquiriesStatus, 200, 'seller can retrieve their own inquiry inbox');
  assert.ok(sellerInbox.inquiries.items.some(item => item.listing_id === pendingListing.id && item.message === 'שלום, אשמח לקבל פרטים נוספים ולתאם שיחה לגבי הרכב.'),
    'seller inbox receives the buyer message for the correct listing');
  assert.equal(sellerInbox.notificationsStatus, 200, 'seller can retrieve their own notifications');
  assert.ok(sellerInbox.notifications.items.some(item => item.type === 'inquiry' && item.listing_id === pendingListing.id),
    'seller receives an inquiry notification for the contacted listing');

  // Opening a notification must await the inbox render, focus the exact inquiry and mutate only its own read state.
  await page.locator('.account-secondary summary').click();
  await page.locator('#myNotifications').click();
  const openedInquiryNotice = sellerInbox.notifications.items.find(item => item.type === 'inquiry' && item.listing_id === pendingListing.id);
  assert.ok(openedInquiryNotice?.id, 'seller notification is linked to the exact buyer inquiry');
  const noticeStatesBeforeOpen = await page.evaluate(async () => {
    const response = await fetch('/api/me/notifications?limit=100');
    const data = await response.json();
    return Object.fromEntries(data.items.map(item => [item.id, item.read_at || null]));
  });
  const inquiryNotice = page.locator(`[data-notification-id="${openedInquiryNotice.id}"]`);
  await inquiryNotice.waitFor({ state: 'visible', timeout: 10000 });
  await inquiryNotice.locator('.notification-action').click();
  const sellerInquiryId = buyerHistory.data.items.find(item => item.listing_id === pendingListing.id).id;
  const targetInquiryCard = page.locator(`[data-inquiry-id="${sellerInquiryId}"]`);
  await targetInquiryCard.waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForFunction(id => {
    const card = document.querySelector(`[data-inquiry-id="${CSS.escape(id)}"]`);
    return document.activeElement === card && card?.classList.contains('notification-target-highlight');
  }, sellerInquiryId, { timeout: 10000 });
  const noticeStatesAfterOpen = await page.evaluate(async () => {
    const response = await fetch('/api/me/notifications?limit=100');
    const data = await response.json();
    return Object.fromEntries(data.items.map(item => [item.id, item.read_at || null]));
  });
  assert.ok(noticeStatesAfterOpen[openedInquiryNotice.id], 'opening the inquiry notification marks its linked notification as read');
  for (const [id, readAt] of Object.entries(noticeStatesBeforeOpen)) {
    if (id !== openedInquiryNotice.id) assert.equal(noticeStatesAfterOpen[id], readAt, 'opening one notification leaves every other notification read state unchanged');
  }

  // Seller follow-up: update the inquiry status and set a simple return-call reminder.
  await page.locator('#myInquiries').click();
  const sellerInquiryCard = page.locator(`[data-inquiry-id="${sellerInquiryId}"]`);
  await sellerInquiryCard.waitFor({ state: 'visible', timeout: 10000 });
  await sellerInquiryCard.locator('[name="status"]').selectOption('contacted');
  await sellerInquiryCard.locator('[name="follow_up_at"]').fill('2027-01-05');
  const saveResponsePromise = page.waitForResponse(response => response.url().includes('/api/me/inquiries/' + sellerInquiryId) && response.request().method() === 'PATCH');
  await sellerInquiryCard.locator('[data-inquiry-form] button[type="submit"]').click();
  const saveResponse = await saveResponsePromise;
  assert.equal(saveResponse.status(), 200, 'seller can update inquiry status and follow-up reminder');
  const persistedBuyerHistory = await buyerPage.evaluate(async () => {
    const response = await fetch('/api/me/sent-inquiries');
    return { status: response.status, data: await response.json() };
  });
  assert.equal(persistedBuyerHistory.status, 200);
  let updatedBuyerInquiry = persistedBuyerHistory.data.items.find(item => item.listing_id === pendingListing.id);
  assert.equal(updatedBuyerInquiry.seller_status, 'contacted', 'seller status is persisted for buyer follow-up');
  assert.equal(updatedBuyerInquiry.buyer_update, '', 'the seller inbox does not add a separate CRM-style buyer-update workflow');
  const savedSellerCard = page.locator(`[data-inquiry-id="${sellerInquiryId}"]`);
  assert.equal(await savedSellerCard.locator('[name="follow_up_at"]').inputValue(), '2027-01-05', 'seller follow-up date is persisted');
  if (!(await buyerPage.locator('.account-secondary').evaluate(details => details.open))) {
    await buyerPage.locator('.account-secondary summary').click();
  }
  await buyerPage.locator('#mySentInquiries').click();
  await buyerPage.waitForFunction(() => document.querySelector('#accountResults')?.textContent.includes('המוכר עדכן שנוצר קשר'), null, { timeout: 10000 });
  assert.match(await buyerPage.locator('#accountResults').textContent(), /המוכר עדכן שנוצר קשר/, 'buyer sees the seller contact status');
  await savedSellerCard.locator('[name="status"]').selectOption('closed');
  const closeResponsePromise = page.waitForResponse(response => response.url().includes('/api/me/inquiries/' + sellerInquiryId) && response.request().method() === 'PATCH');
  await savedSellerCard.locator('[data-inquiry-form] button[type="submit"]').click();
  const closeResponse = await closeResponsePromise;
  assert.equal(closeResponse.status(), 200, 'seller can close an inquiry');
  const closedBuyerHistory = await buyerPage.evaluate(async () => {
    const response = await fetch('/api/me/sent-inquiries');
    return { status: response.status, data: await response.json() };
  });
  assert.equal(closedBuyerHistory.data.items.find(item => item.listing_id === pendingListing.id).seller_status, 'closed',
    'closed inquiry status is reflected in buyer history');

  // A second authenticated buyer must not discover, mutate or delete the first buyer's private inquiry data.
  const privacyBuyerContext = await browser.newContext({ ...devices['iPhone 13'] });
  const privacyBuyerPage = await privacyBuyerContext.newPage();
  privacyBuyerPage.on('pageerror', error => errors.push(error.message));
  await privacyBuyerPage.goto(base, { waitUntil: 'domcontentloaded' });
  await privacyBuyerPage.locator('#showRegister').click();
  await privacyBuyerPage.locator('#authFields input[name="name"]').fill('WebKit Privacy Buyer');
  await privacyBuyerPage.locator('#authFields input[name="email"]').fill(`webkit-privacy-buyer-${Date.now()}@example.test`);
  await privacyBuyerPage.locator('#authFields input[name="phone"]').fill('0509876544');
  await privacyBuyerPage.locator('#authFields input[name="password"]').fill('WebKitPrivacy123!');
  await privacyBuyerPage.locator('#authForm button[type="submit"]').click();
  await privacyBuyerPage.locator('#accountArea').waitFor({ state: 'visible', timeout: 10000 });
  const crossAccountAttempt = await privacyBuyerPage.evaluate(async ({ inquiryId, notificationId }) => {
    const [historyResponse, inboxResponse, notificationsResponse, deleteResponse, mutationResponse] = await Promise.all([
      fetch('/api/me/sent-inquiries'),
      fetch('/api/me/inquiries'),
      fetch('/api/me/notifications'),
      fetch('/api/me/notifications/' + encodeURIComponent(notificationId), { method: 'DELETE' }),
      fetch('/api/me/inquiries/' + encodeURIComponent(inquiryId), {
        method: 'PATCH', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ status: 'contacted' })
      })
    ]);
    return {
      historyStatus: historyResponse.status, history: await historyResponse.json(),
      inboxStatus: inboxResponse.status, inbox: await inboxResponse.json(),
      notificationsStatus: notificationsResponse.status, notifications: await notificationsResponse.json(),
      deleteStatus: deleteResponse.status, deleted: await deleteResponse.json(),
      mutationStatus: mutationResponse.status, mutation: await mutationResponse.json()
    };
  }, { inquiryId: sellerInquiryId, notificationId: openedInquiryNotice.id });
  assert.equal(crossAccountAttempt.historyStatus, 200);
  assert.equal(crossAccountAttempt.history.items.length, 0, 'a second buyer cannot see another buyer sent-inquiry history');
  assert.equal(crossAccountAttempt.inboxStatus, 200);
  assert.equal(crossAccountAttempt.inbox.items.length, 0, 'a buyer account cannot read a seller inquiry inbox');
  assert.equal(crossAccountAttempt.notificationsStatus, 200);
  assert.equal(crossAccountAttempt.notifications.items.some(item => item.id === openedInquiryNotice.id), false,
    'a second buyer cannot see the seller notification');
  assert.equal(crossAccountAttempt.deleteStatus, 200);
  assert.equal(crossAccountAttempt.deleted.deleted, 0, 'a second buyer cannot delete another account notification');
  assert.equal(crossAccountAttempt.mutationStatus, 404, 'a second buyer cannot mutate the seller inquiry');
  const sellerDataAfterForeignAttempts = await page.evaluate(async ({ inquiryId, notificationId }) => {
    const [inquiriesResponse, notificationsResponse] = await Promise.all([
      fetch('/api/me/inquiries'), fetch('/api/me/notifications?limit=100')
    ]);
    const inquiries = await inquiriesResponse.json(), notifications = await notificationsResponse.json();
    return {
      status: inquiries.items.find(item => item.id === inquiryId)?.seller_status,
      notificationStillOwned: notifications.items.some(item => item.id === notificationId)
    };
  }, { inquiryId: sellerInquiryId, notificationId: openedInquiryNotice.id });
  assert.equal(sellerDataAfterForeignAttempts.status, 'closed', 'foreign mutation leaves the seller inquiry unchanged');
  assert.equal(sellerDataAfterForeignAttempts.notificationStillOwned, true, 'foreign deletion leaves the seller notification intact');
  await privacyBuyerContext.close();

  // Exercise seller editing of a published listing through the actual account UI.
  // Switch from the inquiry inbox to the seller inventory and wait for its async render.
  // A saved edit must return the listing to moderation and remove it from public visibility.
  await page.locator('#myListings').click();
  await page.waitForFunction(id => Boolean(document.querySelector(`[data-listing-id="${CSS.escape(id)}"]`)), pendingListing.id, { timeout: 10000 });
  const sellerListingCard = page.locator(`[data-listing-id="${pendingListing.id}"]`);
  await sellerListingCard.waitFor({ state: 'visible', timeout: 10000 });
  assert.equal(await sellerListingCard.count(), 1, 'seller inventory contains the published listing before editing');
  // Open the editor using the visible action a seller actually clicks.
  const editListingAction = sellerListingCard.locator('button[onclick*="editMyListing"]', { hasText: 'עריכת מודעה' });
  await editListingAction.click();
  const editDialog = page.locator('#sellerEditDialog');
  await editDialog.waitFor({ state: 'visible', timeout: 10000 });
  const revisedDescription = 'תיאור מעודכן שנשלח לבדיקה מחדש דרך ממשק המוכר.';
  await editDialog.locator('[name="description"]').fill(revisedDescription);
  const editResponsePromise = page.waitForResponse(response =>
    response.url().includes('/api/me/listings/' + pendingListing.id) && response.request().method() === 'PUT');
  await editDialog.locator('#sellerEditSubmit').click();
  const editResponse = await editResponsePromise;
  assert.equal(editResponse.status(), 200, 'seller can save listing edits from the account UI');
  await editDialog.waitFor({ state: 'hidden', timeout: 10000 });
  const editedPublicDetail = await fetch(base + '/api/listings/' + encodeURIComponent(pendingListing.id));
  assert.equal(editedPublicDetail.status, 404, 'edited published listing is hidden while awaiting re-approval');
  const editedSellerInventory = await page.evaluate(async () => {
    const response = await fetch('/api/me/listings');
    return { status: response.status, data: await response.json() };
  });
  assert.equal(editedSellerInventory.status, 200);
  const editedSellerListing = editedSellerInventory.data.items.find(item => item.id === pendingListing.id);
  assert.equal(editedSellerListing.status, 'pending_review', 'saved edit returns the listing to moderation');
  assert.equal(editedSellerListing.description, revisedDescription, 'seller inventory reflects the saved description');

  // Re-approve the edited listing through the real administrator panel.
  await page.locator('#loadPending').click();
  const editedPendingCard = page.locator('#adminResults .item').filter({ hasText: 'Toyota Corolla' }).first();
  await editedPendingCard.waitFor({ state: 'visible', timeout: 10000 });
  await editedPendingCard.locator('button[onclick*="reviewListing"][onclick*="publish"]').click();
  await page.waitForFunction(() => document.querySelector('#adminResults')?.textContent.includes('אין מודעות שממתינות לבדיקה.'), null, { timeout: 10000 });
  const reapprovedPublicDetail = await fetch(base + '/api/listings/' + encodeURIComponent(pendingListing.id));
  assert.equal(reapprovedPublicDetail.status, 200, 're-approved edited listing returns to public visibility');
  assert.equal((await reapprovedPublicDetail.json()).item.description, revisedDescription, 'public detail exposes the re-approved edited description');

  // Exercise published photo management through the seller inventory UI.
  // Adding a photo to a live listing must return it to moderation; reordering
  // and removing photos must preserve the same review and public-visibility rules.
  const photoCardForUpload = page.locator(`[data-listing-id="${pendingListing.id}"]`);
  const managedPhotoInput = photoCardForUpload.locator('input[type="file"][onchange*="uploadListingImages"]');
  const managedPhotoPng = Buffer.concat([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2cAAAAASUVORK5CYII=', 'base64'), Buffer.alloc(64)]);
  // Keep the PNG signature valid while making the second fixture's bytes distinct;
  // the upload API correctly rejects identical image content as a duplicate.
  const managedPhotoPngSecond = Buffer.concat([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2cAAAAASUVORK5CYII=', 'base64'), Buffer.alloc(64, 1)]);
  const photoUploadResponses = Promise.all([
    page.waitForResponse(response => response.url().endsWith('/api/me/listings/' + pendingListing.id + '/images') && response.request().method() === 'POST'),
    page.waitForResponse(response => response.url().endsWith('/api/me/listings/' + pendingListing.id + '/images') && response.request().method() === 'POST')
  ]);
  await managedPhotoInput.setInputFiles([
    { name: 'managed-photo-one.png', mimeType: 'image/png', buffer: managedPhotoPng },
    { name: 'managed-photo-two.png', mimeType: 'image/png', buffer: managedPhotoPngSecond }
  ]);
  const photoUploads = await photoUploadResponses;
  assert.deepEqual(photoUploads.map(response => response.status()), [201, 201], 'seller can add two distinct photos through the visible inventory control');
  await page.waitForFunction(async id => {
    const response = await fetch('/api/me/listings');
    const data = await response.json();
    return data.items.find(item => item.id === id)?.images?.length === 2;
  }, pendingListing.id, { timeout: 10000 });
  const refreshedInventoryResponsePromise = page.waitForResponse(response =>
    response.url().endsWith('/api/me/listings') && response.request().method() === 'GET', { timeout: 15000 });
  await page.locator('#myListings').click();
  const refreshedInventoryResponse = await refreshedInventoryResponsePromise;
  assert.equal(refreshedInventoryResponse.status(), 200, 'seller inventory refresh succeeds after photo upload');
  const refreshedInventoryData = await refreshedInventoryResponse.json();
  const refreshedPhotoListing = refreshedInventoryData.items.find(item => String(item.id) === String(pendingListing.id));
  assert.equal(refreshedPhotoListing?.images?.length, 2,
    'refreshed seller inventory API includes both persisted photos');
  await page.waitForFunction(id => {
    const card = [...document.querySelectorAll('.seller-listing-item')]
      .find(element => String(element.dataset.listingId) === String(id));
    return card?.querySelectorAll('.seller-managed-photos .seller-managed-photo img').length === 2;
  }, pendingListing.id, { timeout: 15000 });
  assert.equal(await photoCardForUpload.locator('.seller-managed-photos .seller-managed-photo img').count(), 2,
    'both uploaded photos are rendered in the seller inventory after an explicit refresh');
  const hiddenAfterPhotoAdd = await fetch(base + '/api/listings/' + encodeURIComponent(pendingListing.id));
  assert.equal(hiddenAfterPhotoAdd.status, 404, 'listing is hidden publicly while its added photo is reviewed');

  await page.locator('#loadPending').click();
  const photoPendingCard = page.locator('#adminResults .item').filter({ hasText: revisedDescription }).first();
  await photoPendingCard.waitFor({ state: 'visible', timeout: 10000 });
  await photoPendingCard.locator('button[onclick*="reviewListing"][onclick*="publish"]').click();
  await page.waitForFunction(() => document.querySelector('#adminResults')?.textContent.includes('אין מודעות שממתינות לבדיקה.'), null, { timeout: 10000 });

  await page.locator('#myListings').click();
  await page.waitForFunction(id => {
    const card = document.querySelector(`[data-listing-id="${CSS.escape(id)}"]`);
    return card?.querySelectorAll('.seller-managed-photo').length === 2;
  }, pendingListing.id, { timeout: 10000 });
  const photoCard = page.locator(`[data-listing-id="${pendingListing.id}"]`);
  const imageOrderBefore = await page.evaluate(async id => {
    const response = await fetch('/api/me/listings');
    const data = await response.json();
    return data.items.find(item => item.id === id).images.map(image => image.id);
  }, pendingListing.id);
  assert.equal(imageOrderBefore.length, 2, 'seller inventory exposes both managed listing photos');
  await photoCard.locator('.seller-photo-move[aria-label="הזזת תמונה 2 שמאלה"]').click();
  const imageOrderAfter = await page.evaluate(async id => {
    const response = await fetch('/api/me/listings');
    const data = await response.json();
    return data.items.find(item => item.id === id).images.map(image => image.id);
  }, pendingListing.id);
  assert.deepEqual(imageOrderAfter, [imageOrderBefore[1], imageOrderBefore[0]], 'seller UI persists the new cover-photo order');
  const afterReorderPublic = await fetch(base + '/api/listings/' + encodeURIComponent(pendingListing.id));
  assert.equal(afterReorderPublic.status, 404, 'changing the cover photo returns the listing to review and hides it');

  page.once('dialog', dialog => dialog.accept());
  await page.locator(`[data-listing-id="${pendingListing.id}"] .seller-photo-remove[aria-label="הסרת תמונה 2"]`).click();
  await page.waitForFunction(async id => {
    const response = await fetch('/api/me/listings');
    const data = await response.json();
    return data.items.find(item => item.id === id)?.images.length === 1;
  }, pendingListing.id, { timeout: 10000 });
  const afterRemovalInventory = await page.evaluate(async id => {
    const response = await fetch('/api/me/listings');
    const data = await response.json();
    const item = data.items.find(entry => entry.id === id);
    return { status: item.status, images: item.images.map(image => image.id) };
  }, pendingListing.id);
  assert.equal(afterRemovalInventory.status, 'pending_review', 'removing a photo preserves moderation status');
  assert.deepEqual(afterRemovalInventory.images, [imageOrderAfter[0]], 'seller UI removes only the selected photo and retains the cover');
  const afterRemovalPublic = await fetch(base + '/api/listings/' + encodeURIComponent(pendingListing.id));
  assert.equal(afterRemovalPublic.status, 404, 'listing remains private after a photo is removed');

  await page.locator('#loadPending').click();
  const finalPhotoPendingCard = page.locator('#adminResults .item').filter({ hasText: revisedDescription }).first();
  await finalPhotoPendingCard.waitFor({ state: 'visible', timeout: 10000 });
  await finalPhotoPendingCard.locator('button[onclick*="reviewListing"][onclick*="publish"]').click();
  await page.waitForFunction(() => document.querySelector('#adminResults')?.textContent.includes('אין מודעות שממתינות לבדיקה.'), null, { timeout: 10000 });
  const finalPhotoPublicDetail = await fetch(base + '/api/listings/' + encodeURIComponent(pendingListing.id));
  assert.equal(finalPhotoPublicDetail.status, 200, 'listing returns to public visibility after photo review');
  assert.equal((await finalPhotoPublicDetail.json()).item.images.length, 1, 'public listing exposes the retained photo after approval');


  // Business team invitation lifecycle: the invite is email-bound, reserves a seat,
  // grants only the simple team membership, and releases the seat when removed.
  await page.locator('#myInquiries').click();
  const teamPanel = page.locator('#sellerTeamPanel');
  await teamPanel.waitFor({ state: 'visible', timeout: 10000 });
  const teamStaffEmail = `webkit-staff-${Date.now()}@example.test`;
  await teamPanel.locator('#simpleTeamEmail').fill(teamStaffEmail);
  await teamPanel.locator('#simpleTeamInvite button[type="submit"]').click();
  const inviteLink = teamPanel.locator('#simpleTeamInviteResult a');
  await inviteLink.waitFor({ state: 'visible', timeout: 10000 });
  const inviteHref = await inviteLink.getAttribute('href');
  const inviteToken = new URL(inviteHref, base).searchParams.get('team_invite');
  assert.match(inviteToken || '', /^[A-Za-z0-9_-]{40,60}$/, 'seller UI creates a valid shareable team invitation');
  await teamPanel.locator('#simpleTeamEmail').fill(teamStaffEmail);
  await teamPanel.locator('#simpleTeamInvite button[type="submit"]').click();
  await page.waitForFunction(() => document.querySelector('#simpleTeamInviteResult')?.textContent.includes('כבר קיימת הזמנה ממתינה'), null, { timeout: 10000 });
  const mismatchedInviteAttempt = await buyerPage.evaluate(async token => {
    const response = await fetch('/api/me/team/accept', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token })
    });
    return { status: response.status, data: await response.json() };
  }, inviteToken);
  assert.equal(mismatchedInviteAttempt.status, 403, 'an account with a different email cannot accept the invitation');
  const staffContext = await browser.newContext({ ...devices['iPhone 13'] });
  const staffPage = await staffContext.newPage();
  staffPage.on('pageerror', error => errors.push(error.message));
  await staffPage.goto(base + inviteHref, { waitUntil: 'domcontentloaded' });
  await staffPage.waitForFunction(token => new URL(location.href).searchParams.get('team_invite') === token, inviteToken, { timeout: 10000 });
  await staffPage.locator('#showRegister').click();
  await staffPage.locator('#authFields input[name="name"]').fill('WebKit Staff');
  await staffPage.locator('#authFields input[name="email"]').fill(teamStaffEmail);
  await staffPage.locator('#authFields input[name="phone"]').fill('0501234568');
  await staffPage.locator('#authFields input[name="password"]').fill('WebKitStaff123!');
  await staffPage.locator('#authForm button[type="submit"]').click();
  await staffPage.locator('#accountArea').waitFor({ state: 'visible', timeout: 10000 });
  await staffPage.waitForFunction(() => document.querySelector('#sellerPlanPanel')?.textContent.includes('חשבון צוות'), null, { timeout: 10000 });
  const staffTeamState = await staffPage.evaluate(async () => {
    const response = await fetch('/api/me/team');
    return { status: response.status, data: await response.json() };
  });
  assert.equal(staffTeamState.status, 200);
  assert.equal(staffTeamState.data.role, 'sales', 'accepted invitation grants the simple sales membership');
  assert.equal(staffTeamState.data.can_manage, false, 'sales membership cannot manage team seats or invitations');
  assert.equal(staffTeamState.data.members.length, 1, 'sales member can see only their own membership');
  assert.equal(staffTeamState.data.invites.length, 0, 'sales member cannot view private team invitations');
  assert.match(await staffPage.locator('#sellerPlanPanel').textContent(), /חשבון צוות/, 'team member sees the simplified team account state');
  const salesListingAccess = await staffPage.evaluate(async listingId => {
    const calls = [
      ['inventory', '/api/me/listings', { method: 'GET' }],
      ['inventory_export', '/api/me/listings/export', { method: 'GET' }],
      ['inventory_actions', '/api/me/team/inventory/actions', { method: 'GET' }],
      ['edit', '/api/me/listings/' + encodeURIComponent(listingId), { method: 'PUT', headers: { 'content-type': 'application/json' }, body: '{}' }],
      ['delete', '/api/me/listings/' + encodeURIComponent(listingId), { method: 'DELETE' }],
      ['price', '/api/me/listings/bulk-price', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: [listingId], mode: 'set', amount: 80000 }) }],
      ['bulk_status', '/api/me/listings/bulk-status', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: [listingId], action: 'pause' }) }],
      ['status', '/api/me/listings/' + encodeURIComponent(listingId) + '/status', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'pause' }) }]
    ];
    const results = await Promise.all(calls.map(async ([name, url, options]) => {
      const response = await fetch(url, options);
      return { name, status: response.status };
    }));
    return results;
  }, pendingListing.id);
  assert.deepEqual(salesListingAccess, [
    { name: 'inventory', status: 403 },
    { name: 'inventory_export', status: 403 },
    { name: 'inventory_actions', status: 403 },
    { name: 'edit', status: 403 },
    { name: 'delete', status: 403 },
    { name: 'price', status: 403 },
    { name: 'bulk_status', status: 403 },
    { name: 'status', status: 403 }
  ], 'sales membership cannot read, export, edit, delete, price or change the status of business listings');
  await page.evaluate(id => { window.__automarketPermissionListingId = id; }, pendingListing.id);
  const ownerInventoryAfterSalesAttempts = await page.evaluate(async () => {
    const response = await fetch('/api/me/listings');
    const data = await response.json();
    const listing = data.items.find(item => item.id === window.__automarketPermissionListingId);
    return { status: response.status, listing: listing && { id: listing.id, status: listing.status, price: listing.price } };
  });
  assert.equal(ownerInventoryAfterSalesAttempts.status, 200, 'the business owner retains inventory access after denied sales actions');
  assert.deepEqual(ownerInventoryAfterSalesAttempts.listing, { id: pendingListing.id, status: 'published', price: 90000 }, 'denied sales actions do not mutate the owner listing');
  await page.locator('#myInquiries').click();
  await page.waitForFunction(() => document.querySelector('#sellerTeamPanel')?.textContent.includes('2 מתוך 10'), null, { timeout: 10000 });
  const staffMemberId = staffTeamState.data.members[0].user_id;
  const removeStaffButton = teamPanel.locator('.simple-team-remove[data-user="' + staffMemberId + '"]');
  await removeStaffButton.waitFor({ state: 'visible', timeout: 10000 });
  page.once('dialog', dialog => dialog.accept());
  await removeStaffButton.click();
  await page.waitForFunction(() => document.querySelector('#sellerTeamPanel')?.textContent.includes('1 מתוך 10'), null, { timeout: 10000 });
  const removedStaffTeam = await staffPage.evaluate(async () => {
    const response = await fetch('/api/me/team');
    return { status: response.status, data: await response.json() };
  });
  assert.equal(removedStaffTeam.status, 403, 'removing a team member revokes their team access immediately');
  // Exercise status changes through the visible seller inventory controls, not by
  // invoking the underlying window function directly.
  const clickSellerStatusAction = async (label) => {
    await page.locator('#myListings').click();
    const card = page.locator('.seller-listing-item').filter({ hasText: 'Toyota Corolla' }).first();
    await card.waitFor({ state: 'visible', timeout: 10000 });
    const action = card.locator('button').filter({ hasText: label }).first();
    await action.waitFor({ state: 'visible', timeout: 10000 });
    await page.evaluate(() => { window.confirm = () => true; });
    const responsePromise = page.waitForResponse(response =>
      response.url().includes('/api/me/listings/' + pendingListing.id + '/status') &&
      response.request().method() === 'PATCH');
    await action.click();
    return responsePromise;
  };
  // Verify the full seller listing-status lifecycle and the buyer notifications it triggers.
  const pauseResponse = await clickSellerStatusAction('השהיית מודעה');
  assert.equal(pauseResponse.status(), 200, 'seller can pause a published listing through the account UI');
  assert.equal((await pauseResponse.json()).status, 'paused');
  assert.equal((await fetch(base + '/api/listings/' + encodeURIComponent(pendingListing.id))).status, 404, 'paused listing is removed from public search and detail');
  const pauseNotice = await buyerPage.evaluate(async id => {
    const response = await fetch('/api/me/notifications?limit=100');
    const data = await response.json();
    return data.items.filter(item => item.listing_id === id && item.type === 'listing_update' && item.message.includes('הושהתה זמנית'));
  }, pendingListing.id);
  assert.equal(pauseNotice.length, 1, 'buyer who saved the car receives one notification when the seller pauses it');
  const resumeResponse = await clickSellerStatusAction('החזרה לבדיקה');
  assert.equal(resumeResponse.status(), 200, 'seller can request to resume a paused listing');
  assert.equal((await resumeResponse.json()).status, 'pending_review', 'resuming a paused listing requires moderation before it becomes public');
  assert.equal((await fetch(base + '/api/listings/' + encodeURIComponent(pendingListing.id))).status, 404, 'resubmitted listing remains private until moderator approval');
  await page.locator('#loadPending').click();
  const resumedPendingCard = page.locator('#adminResults .item').filter({ hasText: 'Toyota Corolla' }).first();
  await resumedPendingCard.waitFor({ state: 'visible', timeout: 10000 });
  await resumedPendingCard.locator('button[onclick*="reviewListing"][onclick*="publish"]').click();
  await page.waitForFunction(() => document.querySelector('#adminResults')?.textContent.includes('אין מודעות שממתינות לבדיקה.'), null, { timeout: 10000 });
  assert.equal((await fetch(base + '/api/listings/' + encodeURIComponent(pendingListing.id))).status, 200, 'moderator approval restores the listing to public visibility');
  const soldResponse = await clickSellerStatusAction('סימון כנמכרה');
  assert.equal(soldResponse.status(), 200, 'seller can mark a published listing as sold');
  assert.equal((await soldResponse.json()).status, 'sold');
  assert.equal((await fetch(base + '/api/listings/' + encodeURIComponent(pendingListing.id))).status, 404, 'sold listing is no longer publicly available');
  const soldNotice = await buyerPage.evaluate(async id => {
    const response = await fetch('/api/me/notifications?limit=100');
    const data = await response.json();
    return data.items.filter(item => item.listing_id === id && item.type === 'listing_update' && item.message.includes('סומן כנמכר'));
  }, pendingListing.id);
  assert.equal(soldNotice.length, 1, 'buyer who saved the car receives one sold notification');
  const reopenResponse = await clickSellerStatusAction('החזרה למכירה');
  assert.equal(reopenResponse.status(), 200, 'seller can reopen a sold listing');
  assert.equal((await reopenResponse.json()).status, 'pending_review', 'reopening a sold listing also requires moderation');
  await page.locator('#loadPending').click();
  const reopenedPendingCard = page.locator('#adminResults .item').filter({ hasText: 'Toyota Corolla' }).first();
  await reopenedPendingCard.waitFor({ state: 'visible', timeout: 10000 });
  await reopenedPendingCard.locator('button[onclick*="reviewListing"][onclick*="publish"]').click();
  await page.waitForFunction(() => document.querySelector('#adminResults')?.textContent.includes('אין מודעות שממתינות לבדיקה.'), null, { timeout: 10000 });
  assert.equal((await fetch(base + '/api/listings/' + encodeURIComponent(pendingListing.id))).status, 200, 'reopened listing is public only after the second moderator approval');

  // Buyer can remove a saved vehicle from the actual favorites panel; removal persists.
  await buyerPage.locator('#myFavorites').click();
  const favoriteCardForRemoval = buyerPage.locator(`[data-favorite="${pendingListing.id}"]`);
  await favoriteCardForRemoval.waitFor({ state: 'visible', timeout: 10000 });
  const removeFavoriteResponse = buyerPage.waitForResponse(response =>
    response.url().includes('/api/me/favorites/' + pendingListing.id) && response.request().method() === 'DELETE');
  await favoriteCardForRemoval.locator('button[onclick^="removeFavorite("]').click();
  assert.equal((await removeFavoriteResponse).status(), 200, 'buyer can remove a saved vehicle from the favorites UI');
  await buyerPage.waitForFunction(id => !document.querySelector(`[data-favorite="${CSS.escape(id)}"]`), pendingListing.id, { timeout: 10000 });
  const favoritesAfterRemoval = await buyerPage.evaluate(async () => {
    const response = await fetch('/api/me/favorites');
    return { status: response.status, data: await response.json() };
  });
  assert.equal(favoritesAfterRemoval.status, 200);
  assert.equal(favoritesAfterRemoval.data.items.some(item => item.id === pendingListing.id), false,
    'removed favorite is absent from the buyer account after the UI action');
  await buyerPage.reload({ waitUntil: 'domcontentloaded' });
  await buyerPage.locator('#accountArea').waitFor({ state: 'visible', timeout: 10000 });
  const favoritesAfterReload = await buyerPage.evaluate(async () => {
    const response = await fetch('/api/me/favorites');
    const data = await response.json();
    return data.items;
  });
  assert.equal(favoritesAfterReload.some(item => item.id === pendingListing.id), false,
    'favorite removal remains persisted after a buyer page reload');


  await staffContext.close();

  await buyerContext.close();
  await context.close();

  const desktop = await browser.newContext({ viewport: { width: 1365, height: 900 } });
  const desktopPage = await desktop.newPage();
  desktopPage.on('pageerror', error => errors.push(error.message));
  await desktopPage.goto(base, { waitUntil: 'domcontentloaded' });
  await desktopPage.locator('#q').waitFor({ state: 'visible' });
  const desktopWidth = await desktopPage.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
  assert.ok(desktopWidth.scrollWidth <= desktopWidth.width + 1, `desktop viewport has no horizontal overflow: ${JSON.stringify(desktopWidth)}`);
  assert.deepEqual(errors, [], 'no uncaught frontend JavaScript errors in WebKit');
  await desktop.close();
  console.log('PASS WebKit mobile emulation: iPhone 13, Hebrew RTL, search input, 320px narrow viewport, desktop layout and no uncaught page errors.');
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
  await rm(temp, { recursive: true, force: true });
}
