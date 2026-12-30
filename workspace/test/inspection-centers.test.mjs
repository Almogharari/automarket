import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';

let server, base, temp;

before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-inspection-centers-'));
  process.env.NODE_ENV = 'test';
  process.env.AUTOMARKET_DB = join(temp, 'test.sqlite');
  process.env.AUTOMARKET_UPLOAD_DIR = join(temp, 'uploads');
  const mod = await import('../server.mjs');
  server = mod.server;
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
  if (temp) await rm(temp, { recursive: true, force: true });
});

test('inspection directory rejects missing, too-short and control-character locations before provider access', async () => {
  const originalFetch = globalThis.fetch;
  let providerCalls = 0;
  globalThis.fetch = async () => { providerCalls++; throw new Error('provider should not be called'); };
  try {
    for (const location of ['', 'ח', 'חיפה\u0000מרכז']) {
      const response = await originalFetch(`${base}/api/inspection-centers?location=${encodeURIComponent(location)}`);
      assert.equal(response.status, 400);
      assert.equal((await response.json()).error, 'location_required');
    }
    assert.equal(providerCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('inspection directory bounds radius, filters invalid coordinates, sanitizes contacts and caches results', async () => {
  const originalFetch = globalThis.fetch;
  let geocoderCalls = 0, overpassCalls = 0, overpassBody = '';
  globalThis.fetch = async (input, options = {}) => {
    const url = new URL(input);
    if (url.hostname === 'nominatim.openstreetmap.org') {
      geocoderCalls++;
      return new Response(JSON.stringify([{ lat: '32.794', lon: '34.989' }]), { status: 200 });
    }
    if (url.hostname === 'overpass-api.de') {
      overpassCalls++;
      overpassBody = String(options.body?.get?.('data') ?? options.body);
      return new Response(JSON.stringify({ elements: [
        { type: 'node', id: 11, lat: 32.800, lon: 34.990, tags: {
          name: 'מכון קרוב', phone: 'javascript:alert(1)', website: 'javascript:alert(1)',
          'addr:city': 'חיפה'
        } },
        { type: 'node', id: 12, lat: 32.810, lon: 34.995, tags: {
          name: 'מכון רחוק', phone: '04-1234567', website: 'https://example.test/'
        } },
        { type: 'node', id: 13, lat: null, lon: 34.99, tags: { name: 'מיקום לא תקין' } },
        { type: 'node', id: 14, lat: 999, lon: 181, tags: { name: 'קואורדינטות מחוץ לטווח' } },
        { type: 'node', id: 15, lat: 34.2, lon: 35.9, tags: { name: 'מחוץ לרדיוס' } }
      ] }), { status: 200 });
    }
    throw new Error(`unexpected provider: ${url.hostname}`);
  };
  try {
    const url = `${base}/api/inspection-centers?location=${encodeURIComponent('חיפה')}&radius=100`;
    const first = await originalFetch(url);
    assert.equal(first.status, 200);
    const data = await first.json();
    assert.equal(data.radius_km, 50, 'requested radius is capped at 50 km');
    assert.match(overpassBody, /around:50000,/);
    assert.equal(data.items.length, 2, 'entries with invalid coordinates or outside the requested radius are discarded');
    assert.equal(data.items[0].name, 'מכון קרוב');
    assert.equal(data.items[0].phone, null, 'unsafe contact phone is discarded');
    assert.equal(data.items[0].website, null, 'non-HTTP website is discarded');
    assert.ok(data.items[0].distance_km <= data.items[1].distance_km, 'results are sorted by distance');
    assert.equal(data.items[1].phone, '04-1234567');
    assert.equal(data.items[1].website, 'https://example.test/');
    assert.match(data.notice, /המאגר עשוי להיות חלקי/);
    assert.match(data.source.attribution, /OpenStreetMap/);

    const cached = await originalFetch(url);
    assert.equal(cached.status, 200);
    assert.equal((await cached.json()).cached, true);
    assert.equal(geocoderCalls, 1);
    assert.equal(overpassCalls, 1, 'repeat searches use the six-hour server cache');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('inspection directory returns a safe fallback when the external places provider is unavailable', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async input => {
    const url = new URL(input);
    if (url.hostname === 'nominatim.openstreetmap.org') {
      return new Response(JSON.stringify([{ lat: '32.794', lon: '34.989' }]), { status: 200 });
    }
    if (url.hostname === 'overpass-api.de') return new Response('unavailable', { status: 503 });
    throw new Error(`unexpected provider: ${url.hostname}`);
  };
  try {
    const response = await originalFetch(`${base}/api/inspection-centers?location=${encodeURIComponent('קריית מוצקין')}`);
    assert.equal(response.status, 503);
    const data = await response.json();
    assert.equal(data.error, 'inspection_search_unavailable');
    assert.match(data.maps_search_url, /^https:\/\/www\.google\.com\/maps\/search\//);
    assert.equal(data.source, 'OpenStreetMap');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
