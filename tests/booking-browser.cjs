// UI regression uses an intercepted map SDK; real provider smoke is explicitly separate.
const mapSdkFixture = require('./fixtures/google-maps.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.YMO_PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.YMO_BROWSER_ORIGIN || 'http://127.0.0.1:8082';
const output = path.resolve('.expo/booking-browser');

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ ...(process.env.YMO_BROWSER_EXECUTABLE ? {executablePath:process.env.YMO_BROWSER_EXECUTABLE} : {channel:'chrome'}), headless: true });
  try {
    for (const [name, width, height, colorScheme] of [
      ['desktop', 1440, 1024, 'light'], ['desktop-small', 1024, 900, 'light'], ['desktop-short', 1366, 600, 'light'],
      ['tablet', 768, 1024, 'light'], ['mobile', 390, 844, 'light'],
      ['narrow', 320, 740, 'light'], ['dark', 390, 844, 'dark'],
    ]) {
      const page = await browser.newPage({ viewport: { width, height }, colorScheme });
      page.setDefaultTimeout(10000);
      const errors = [], mutations = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => { if (['error', 'warning'].includes(message.type())) errors.push(message.text()); });
      page.on('request', request => { if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method()) && !new URL(request.url()).pathname.startsWith('/api/customer/places/') && new URL(request.url()).pathname !== '/api/customer/quotes/preview') mutations.push(request.url()); });
      await page.route('**/api/customer/quotes/preview',route=>require('./fixtures/quotes.cjs').fulfill(route));
await page.route('**/api/customer/places/**', route => route.fulfill({contentType:'application/json',body:'{"suggestions":[]}'}));
      await page.route('https://maps.googleapis.com/**', route => route.fulfill({ contentType: 'application/javascript', body: mapSdkFixture }));
      await page.route('https://www.google.com/maps/embed**', route => route.fulfill({ contentType: 'text/html', body: '<html><body><p>Google embed UI fixture</p></body></html>' }));
      await page.goto(origin + '/booking', { waitUntil: 'networkidle' });
      await page.getByRole('heading', { name: 'Xác nhận đặt xe', level: 1, exact: true }).waitFor();
      await page.getByRole('heading', {name:'Chưa có hành trình',exact:true}).waitFor();
      assert.equal(await page.locator('#ymo-booking-map').count(), 0, 'No sample city map without a real journey');
      await page.getByRole('button', {name:'Chọn điểm đón và điểm đến',exact:true}).click();
      await page.getByRole('combobox', {name:'Điểm đón',exact:true}).fill('Trường Sĩ quan Lục quân 2');
      await page.getByRole('combobox', {name:'Điểm đến',exact:true}).fill('Ga Biên Hòa');
      await page.getByRole('button', {name:'Đặt xe ngay',exact:true}).click();
      await page.getByText('Trường Sĩ quan Lục quân 2', { exact: true }).waitFor();
      await page.waitForFunction(()=>document.querySelector('[data-testid=booking-total]')?.textContent==='35.500 đ');
      await page.getByRole('radio',{name:/^Ô tô 4 chỗ,.*82\.000 đ/}).waitFor();
      await page.getByRole('radio',{name:/^Ô tô 7 chỗ,.*94\.000 đ/}).waitFor();
      assert.equal(await page.getByText('Chọn để tính',{exact:true}).count(),0);
      assert.equal(await page.locator('#ymo-selected-stops').count(),0);
      const geometry = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > innerWidth,
        map: document.querySelector('#ymo-booking-map').getBoundingClientRect().toJSON(),
        panel: document.querySelector('#ymo-booking-options').getBoundingClientRect().toJSON(),
        visibleNav: !!document.querySelector('#ymo-navigation').getClientRects().length,
        panelBackground: getComputedStyle(document.querySelector('#ymo-booking-options')).backgroundColor,
        pageHeight: document.querySelector('#ymo-booking-page').clientHeight,
        contentHeight: document.querySelector('#ymo-booking-page').scrollHeight,
        submitBottom: document.querySelector('#ymo-booking-submit').getBoundingClientRect().bottom,
        viewportHeight: innerHeight,
        unloadedImages: [...document.images].filter(image => image.getClientRects().length && (!image.complete || !image.naturalWidth)).length,
      }));
      assert.equal(geometry.overflow, false, name + ': overflow');
      if (width >= 1024) {
        assert.ok(geometry.contentHeight <= geometry.pageHeight + 1, name + ': fits viewport vertically');
        assert.ok(geometry.submitBottom <= geometry.viewportHeight, name + ': booking action is fully visible');
      }
      assert.equal(geometry.panelBackground, 'rgb(255, 255, 255)', name + ': vehicle panel stays light');
      assert.equal(geometry.unloadedImages, 0, name + ': image loading');
      assert.equal(geometry.visibleNav, false, name + ': booking uses its own banner');
      if (width >= 1024) assert.ok(geometry.panel.left > geometry.map.right, name + ': two columns');
      else assert.ok(geometry.panel.top > geometry.map.bottom, name + ': stacked layout');
      await page.screenshot({ path: path.join(output, name + '.png') });

      await page.getByRole('radio', { name: /^Ô tô 4 chỗ,/ }).click();
      await page.waitForFunction(()=>document.querySelector('[data-testid=booking-total]')?.textContent==='82.000 đ');
      await page.getByRole('radio', { name: /^Ô tô 7 chỗ,/ }).click();
      await page.waitForFunction(()=>document.querySelector('[data-testid=booking-total]')?.textContent==='94.000 đ');
      await page.getByRole('radio', { name: /^Xe máy,/ }).focus();
      await page.keyboard.press('Space');
      await page.waitForFunction(()=>document.querySelector('[data-testid=booking-total]')?.textContent==='35.500 đ');
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(()=>document.querySelector('[data-testid=booking-total]')?.textContent==='82.000 đ');
      await page.keyboard.press('ArrowLeft');
      await page.waitForFunction(()=>document.querySelector('[data-testid=booking-total]')?.textContent==='35.500 đ');
      if (await page.locator('iframe[data-ymo-map-mode="embed"]').count()) {
        assert.equal(await page.getByRole('button', { name: 'Hiển thị vị trí của tôi', exact: true }).count(), 0);
      } else {
        await page.locator('#ymo-booking-map [data-map-fixture="true"]').waitFor();
        assert.equal(await page.getByRole('button', { name: 'Hiển thị vị trí của tôi', exact: true }).isEnabled(), true);
      }

      if (name === 'mobile') {
        await page.getByRole('button', { name: 'Chỉnh sửa điểm đón và điểm đến', exact: true }).click();
        await page.getByRole('combobox', { name: 'Điểm đón mới', exact: true }).fill('');
        await page.getByRole('button', { name: 'Lưu hành trình', exact: true }).click();
        await page.getByText('Vui lòng nhập điểm đón.', { exact: true }).waitFor();
        await page.getByRole('combobox', { name: 'Điểm đón mới', exact: true }).fill('Bến xe Miền Đông');
        await page.getByRole('combobox', { name: 'Điểm đến mới', exact: true }).fill('Sân bay Tân Sơn Nhất');
        await page.getByRole('button', { name: 'Lưu hành trình', exact: true }).click();
        await page.getByText('Bến xe Miền Đông', { exact: true }).waitFor();
        assert.equal(page.url(), origin + '/booking', 'Addresses never enter the URL');
        await page.getByRole('button', { name: 'Phương thức thanh toán, tiền mặt', exact: true }).click();
        await page.getByRole('dialog', { name: 'Phương thức thanh toán', exact: true }).waitFor();
        await page.getByText('Sắp ra mắt', { exact: true }).waitFor();
        await page.keyboard.press('Escape');
        await page.getByRole('button', { name: 'Mã giảm giá / ưu đãi, chưa áp dụng', exact: true }).click();
        await page.getByText('Ưu đãi đang được cập nhật', { exact: true }).waitFor();
        await page.getByRole('button', { name: 'Đã hiểu', exact: true }).click();
        await page.getByRole('button', { name: 'Đặt xe ngay', exact: true }).click();
        await page.getByText('Đăng nhập để đặt xe', { exact: true }).waitFor();
        await page.getByRole('button', { name: 'Đóng', exact: true }).click();
        await page.reload({ waitUntil: 'networkidle' });
        await page.getByText('Bến xe Miền Đông', { exact: true }).waitFor();
        await page.getByText('Sân bay Tân Sơn Nhất', { exact: true }).waitFor();
        assert.equal(await page.locator('#ymo-booking-example').count(), 0, 'Refresh must not replace a real journey with sample data');
        assert.equal(await page.locator('iframe[data-ymo-map-mode="embed"]').count(),process.env.YMO_BROWSER_MAP_MODE==='sdk'?0:1,'Configured map mode is preserved');
        assert.equal(await page.locator('#ymo-selected-stops').count(),0,'Addresses appear only in JourneyCard');
        await page.getByRole('button', { name: 'Quay lại', exact: true }).click();
        await page.getByRole('heading', { level: 1, name: /Đặt xe nhanh chóng/ }).waitFor();
      }
      assert.deepEqual(errors, [], name + ': browser console');
      assert.deepEqual(mutations, [], name + ': preview never submits a real booking');
      console.log(name + ': layout, fares, controls and console OK');
      await page.close();
    }
    console.log('Screenshots: ' + output);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
