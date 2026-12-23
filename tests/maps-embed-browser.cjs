// Real official Google Share/Embed, not an API-key SDK or GPS fixture test.
const { chromium } = require(process.env.YMO_PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
(async () => { const browser = await chromium.launch({ channel: 'chrome', headless: true }); const result = { mode: 'real-google-share-embed', origin: process.env.YMO_BROWSER_ORIGIN || 'http://localhost:8081', appSdkKeyRequests: 0, checks: [], errors: [] }; try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    page.setDefaultTimeout(40000);
    page.on('request', r => { if (r.url().startsWith('https://maps.googleapis.com/maps/api/js?key=')) {
        if (r.frame() === page.mainFrame())
            result.appSdkKeyRequests++;
        else
            result.googleManagedFrameSdkRequests = (result.googleManagedFrameSdkRequests || 0) + 1;
    } });
    page.on('pageerror', e => result.errors.push(e.message.replace(/AIza[A-Za-z0-9_-]+/g, '[REDACTED]')));
    await page.goto(result.origin + '/booking', { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Xác nhận đặt xe', exact: true }).waitFor();
    const iframe = page.frameLocator('iframe[title="Bản đồ Google Maps"]');
    await iframe.locator('.gm-style').waitFor({ state: 'visible' });
    result.checks.push('actual-google-map-frame-rendered');
    await page.waitForTimeout(1200);
    result.googleAttribution = await iframe.locator('body').innerText().then(text => ({ hasGoogle: /Google/.test(text), hasTerms: /Terms|Điều khoản/.test(text) }));
    assert.equal(result.googleAttribution.hasGoogle, true);
    assert.equal(result.googleAttribution.hasTerms, true);
    await page.waitForFunction(() => { const map = document.querySelector('#ymo-booking-map'); return !!map && !map.textContent.includes('Đang tải bản đồ'); });
    assert.equal(await page.getByRole('button', { name: 'Hiển thị vị trí của tôi', exact: true }).count(), 0);
    result.checks.push('no-unavailable-api-location-control');
    for (const width of [1440, 1024, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
        assert((await page.locator('#ymo-booking-map').boundingBox()).height >= 220);
        result.checks.push('responsive-' + width);
    }
    await page.getByRole('button', { name: 'Chỉnh sửa điểm đón và điểm đến', exact: true }).click();
    await page.getByRole('textbox', { name: 'Điểm đón mới', exact: true }).fill('Bến xe Miền Đông');
    await page.getByRole('button', { name: 'Lưu hành trình', exact: true }).click();
    await page.getByText('Bến xe Miền Đông', { exact: true }).waitFor();
    result.checks.push('manual-address-still-works');
    assert.equal(result.appSdkKeyRequests, 0);
    assert.equal(result.errors.length, 0);
    fs.mkdirSync('.expo/maps-browser', { recursive: true });
    await page.screenshot({ path: '.expo/maps-browser/google-embed-real-mobile.png', fullPage: true });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.screenshot({ path: '.expo/maps-browser/google-embed-real-desktop.png', fullPage: true });
    result.status = 'PASS';
}
catch (e) {
    result.status = 'FAIL';
    result.failure = e.message.replace(/AIza[A-Za-z0-9_-]+/g, '[REDACTED]').slice(0, 500);
    process.exitCode = 1;
}
finally {
    await browser.close();
    fs.writeFileSync('.expo/maps-embed-live-result.json', JSON.stringify(result, null, 2));
    console.log(JSON.stringify(result));
} })();
