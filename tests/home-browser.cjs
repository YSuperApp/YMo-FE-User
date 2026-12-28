// Run against the local exported SSR preview. Uses the same opt-in browser tooling as other browser checks.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.YMO_PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.YMO_BROWSER_ORIGIN || 'http://127.0.0.1:8082';
const output = path.resolve('.expo/home-browser');

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ ...(process.env.YMO_CHROME_PATH ? { executablePath: process.env.YMO_CHROME_PATH } : { channel: 'chrome' }), headless: true });
  try {
    for (const [name, width, height, colorScheme] of [
      ['desktop', 1200, 1000, 'light'], ['mobile', 390, 844, 'light'],
      ['narrow', 320, 740, 'light'], ['tablet', 820, 1180, 'light'], ['dark', 390, 844, 'dark'],
    ]) {
      const page = await browser.newPage({ viewport: { width, height }, colorScheme });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => { if (['error', 'warning'].includes(message.type())) errors.push(message.text()); });
      await page.route('**/api/customer/quotes/preview',route=>require('./fixtures/quotes.cjs').fulfill(route));
      await page.route('https://www.google.com/maps/embed**',route=>route.fulfill({contentType:'text/html',body:'<p>Embed fixture</p>'}));
      await page.route('**/api/customer/places/**', route=>route.fulfill({status:route.request().method()==='OPTIONS'?204:200,headers:require('./fixtures/quotes.cjs').headers,body:route.request().method()==='OPTIONS'?'':'{"suggestions":[]}'}));
      await page.goto(origin, { waitUntil: 'networkidle' });
      await page.getByRole('heading', { level: 1, name: /Đặt xe nhanh chóng/ }).waitFor();
      const geometry = await page.evaluate(() => ({
        width: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth,
        booking: document.querySelector('#ymo-home-booking').getBoundingClientRect().width,
        bookingBackground: getComputedStyle(document.querySelector('#ymo-home-booking')).backgroundColor,
        navigationBackground: getComputedStyle(document.querySelector('#ymo-navigation')).backgroundColor,
        colorScheme: getComputedStyle(document.documentElement).colorScheme,
      }));
      assert.equal(geometry.overflow, false, name + ': horizontal overflow');
      assert.equal(geometry.bookingBackground, 'rgb(255, 255, 255)', name + ': booking stays light');
      assert.equal(geometry.navigationBackground, 'rgb(255, 255, 255)', name + ': navigation stays light');
      assert.equal(geometry.colorScheme, 'light', name + ': browser controls stay light');
      assert.ok(geometry.booking <= width - 28, name + ': booking fits viewport');
      if (width >= 1024) assert.ok(geometry.booking >= 450, 'Desktop booking has a usable form column');
      const destinations = await page.locator('#ymo-navigation-inner > a:visible').evaluateAll(items => items.map(item => item.getAttribute('href')));
      assert.deepEqual(destinations, width >= 1024 ? ['/', '/schedule', '/wallet', '/history'] : ['/', '/schedule', '/wallet', '/history', '/account']);
      await page.screenshot({ path: path.join(output, name + '.png') });

      if (name === 'mobile') {
        await page.getByRole('button', { name: 'Đặt xe ngay', exact: true }).click();
        await page.getByText('Vui lòng nhập điểm đón.', { exact: true }).waitFor();
        await page.getByRole('combobox', { name: 'Điểm đón', exact: true }).fill('Trường Sĩ quan Lục quân 2');
        await page.getByRole('combobox', { name: 'Điểm đến', exact: true }).fill('Ga Biên Hòa');
        await page.getByRole('button', { name: 'Đổi điểm đón và điểm đến' }).click();
        assert.equal(await page.getByRole('combobox', { name: 'Điểm đón', exact: true }).inputValue(), 'Ga Biên Hòa');
        assert.equal(await page.getByRole('combobox', { name: 'Điểm đến', exact: true }).inputValue(), 'Trường Sĩ quan Lục quân 2');
        await page.getByRole('radio', { name: 'Ô tô 4 chỗ', exact: true }).click();
        assert.equal(await page.getByRole('radio', { name: 'Ô tô 4 chỗ', exact: true }).getAttribute('aria-checked'), 'true');
        await page.getByRole('button', { name: 'Đặt xe ngay', exact: true }).click();
        await page.getByRole('heading', { name: 'Xác nhận đặt xe', exact: true }).waitFor();
        assert.equal(new URL(page.url()).pathname, '/booking');
        await page.waitForFunction(()=>document.querySelector('[data-testid=booking-total]')?.textContent==='82.000 đ');
        await page.screenshot({ path: path.join(output, 'confirmation.png') });
        await page.getByRole('button', { name: 'Quay lại', exact: true }).click();
        await page.getByRole('heading', { level: 1, name: /Đặt xe nhanh chóng/ }).waitFor();
        await page.getByRole('radio', { name: 'Di chuyển an tâm mỗi ngày', exact: true }).click();
        assert.equal(await page.getByRole('radio', { name: 'Di chuyển an tâm mỗi ngày', exact: true }).getAttribute('aria-checked'), 'true');
        await page.getByRole('button', { name: 'Thông báo', exact: true }).click();
        await page.getByText('Chưa có thông báo mới', { exact: true }).waitFor();
        await page.getByRole('button', { name: 'Đóng', exact: true }).click();
        for (const [href, heading] of [['/history', 'Lịch sử chuyến'], ['/schedule', 'Đặt lịch trước'], ['/wallet', 'Ví & Thanh toán'], ['/account', 'Tài khoản']]) {
          await page.goto(origin + href, { waitUntil: 'networkidle' });
          await page.getByRole('heading', { name: heading, level: 1, exact: true }).waitFor();
          assert.equal(await page.locator('a[aria-current="page"]').getAttribute('href'), href);
        }
      }
      assert.deepEqual(errors, [], name + ': browser console');
      console.log(name + ': layout, images and console OK');
      await page.close();
    }
    console.log('Screenshots: ' + output);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
