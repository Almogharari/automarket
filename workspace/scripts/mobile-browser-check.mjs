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
