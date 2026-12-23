// Explicit opt-in: this harness loads Google Maps with the configured Web key.
if (!process.argv.includes('--live')) { console.error('Pass --live only after project billing/quota approval.'); process.exit(1); }
const { chromium } = require(process.env.YMO_PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
// Compare only in memory; never print or persist the key or request query.
const envLine = fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).find(line => line.trim().startsWith('EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY='));
const configuredWebKey = envLine?.slice(envLine.indexOf('=') + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const result = { mode: 'real-google-js', mapScriptRequests: 0, locationFixture: 'public-landmark-synthetic', errors: [], checks: [] };
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ['geolocation'], geolocation: { latitude: 10.7769, longitude: 106.7009 } });
    const page = await context.newPage(); page.setDefaultTimeout(35000);
    result.network = [];
    page.on('response', response => { const url = new URL(response.url()); if (/googleapis.com$/.test(url.hostname) || (url.hostname === 'localhost' && response.status() >= 400)) result.network.push({host:url.hostname,path:url.pathname,status:response.status()}); });
    page.on('requestfailed', request => { const url = new URL(request.url()); if (/googleapis.com$/.test(url.hostname)) result.network.push({host:url.hostname,path:url.pathname,failed:true}); });
    await page.addInitScript(() => {
      window.__ymoGeoCalls = 0;
      const original = navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);
      navigator.geolocation.getCurrentPosition = (...args) => { window.__ymoGeoCalls++; return original(...args); };
    });
    page.on('request', request => { if (request.url().startsWith('https://maps.googleapis.com/maps/api/js?')) { result.mapScriptRequests++; result.webKeyMatchesFile = new URL(request.url()).searchParams.get('key') === configuredWebKey; } });
    page.on('console', message => {
      if (!['error', 'warning'].includes(message.type())) return;
      const text = message.text();
      const code = text.match(/Google Maps JavaScript API (?:error|warning): ([A-Za-z]+)/);
      if (code) result.errors.push('GoogleMaps:' + code[1]);
      else result.errors.push(message.type() + ':' + text.replace(/AIza[A-Za-z0-9_-]+/g, '[REDACTED]').replace(/https?:[^\s]+/g, '[URL]').slice(0, 300));
    });
    page.on('pageerror', () => result.errors.push('PageRuntimeError'));
    await page.goto((process.env.YMO_BROWSER_ORIGIN || 'http://localhost:8086') + '/booking', { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Xác nhận đặt xe', exact: true }).waitFor();
    await page.locator('[data-ymo-map-mode]').first().waitFor();
    if (await page.locator('[data-ymo-map-mode="embed"]').count()) throw new Error('SDK harness requires EXPO_PUBLIC_GOOGLE_MAPS_WEB_MODE=sdk on the test server; use maps-embed-browser.cjs for Embed mode.');
    assert.equal(await page.evaluate(() => window.__ymoGeoCalls), 0);
    result.checks.push('no-location-request-before-click');
    await page.locator('#ymo-booking-map').waitFor({ state: 'visible' });
    await page.waitForFunction(() => { const map = document.querySelector('#ymo-booking-map'); return !!map && (map.textContent.includes('Chưa tải được bản đồ') || !!map.querySelector('.gm-style')); });
    await page.waitForFunction(() => { const map = document.querySelector('#ymo-booking-map'); return !!map && !map.textContent.includes('Đang tải bản đồ'); });
    const state = await page.locator('#ymo-booking-map').innerText();
    if (state.includes('Chưa tải được bản đồ') || await page.locator('.gm-err-container').count()) {
      result.diagnostics = await page.evaluate(() => ({ mapsLoaded: !!window.google?.maps, mapClass: typeof window.google?.maps?.Map, mapChildren: document.querySelector('[aria-label="Bản đồ Google Maps"]')?.childElementCount }));
      throw new Error('REAL_MAP_NOT_READY');
    }
    assert.ok(await page.locator('#ymo-booking-map .gm-style').count());
    result.checks.push('google-map-rendered');
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      const bounds = await page.locator('#ymo-booking-map').boundingBox(); assert(bounds.height >= 220);
      result.checks.push('responsive-' + width);
    }
    await page.getByRole('button', { name: 'Hiển thị vị trí của tôi', exact: true }).click();
    await page.getByText('Đã lấy được vị trí. Điểm đón chưa thay đổi.', { exact: true }).waitFor();
    result.checks.push('granted-location-fixture');
    await page.getByText('Trường Sĩ quan Lục quân 2', { exact: true }).waitFor();
    result.checks.push('location-does-not-rewrite-journey');
    fs.mkdirSync('.expo/maps-browser', { recursive: true });
    await page.screenshot({ path: '.expo/maps-browser/google-live-mobile.png', fullPage: true });
    assert.equal(result.mapScriptRequests, 1);
    result.checks.push('one-sdk-script-across-viewport-changes');
    result.status = 'PASS';
  } catch (error) { result.status = 'FAIL'; result.failure = error.message.replace(/AIza[A-Za-z0-9_-]+/g, '[REDACTED]').slice(0, 250); process.exitCode = 1; }
  finally { await browser.close(); fs.writeFileSync('.expo/maps-live-result.json', JSON.stringify(result, null, 2)); console.log(JSON.stringify(result)); }
})();
