const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.YMO_PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.YMO_BROWSER_ORIGIN || 'http://127.0.0.1:8082';
const output = path.resolve('.expo/visual-detail-browser');

async function fieldGeometry(page, name) {
  return page.getByRole('combobox', { name, exact: true }).evaluate(input => {
    const field = input.closest('[data-testid="text-field"]');
    const label = field.querySelector('[dir="auto"]');
    return { input: input.getBoundingClientRect().toJSON(), field: field.getBoundingClientRect().toJSON(),
      label: label.getBoundingClientRect().toJSON(), outline: getComputedStyle(input).outlineStyle,
      family: getComputedStyle(input).fontFamily, border: getComputedStyle(field).borderColor };
  });
}
function checkField(geometry, name) {
  assert.match(geometry.family, /Be Vietnam Pro/, name + ': bundled input font');
  assert.equal(geometry.outline, 'none', name + ': no inner rectangular focus ring');
  assert.equal(geometry.border, 'rgb(0, 85, 235)', name + ': focus remains visible on field');
  assert.ok(geometry.label.bottom <= geometry.input.top + 1, name + ': label does not cover text');
  assert.ok(geometry.input.bottom <= geometry.field.bottom - 4, name + ': text fits inside field');
  assert.ok(geometry.input.left >= geometry.field.left + 8, name + ': text has safe left padding');
}
(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    for (const width of [1920, 1440, 1200, 1024, 768, 390, 320]) {
      const page = await browser.newPage({ viewport: { width, height: 1000 }, colorScheme: 'dark' });
      page.setDefaultTimeout(10000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => { if (['error', 'warning'].includes(message.type())) errors.push(message.text()); });
      await page.goto(origin, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const geometry = await page.evaluate(() => ({
        viewport: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth,
        fonts: [...document.fonts].filter(font => font.status === 'loaded').map(font => font.family),
        family: getComputedStyle(document.querySelector('#ymo-home-heading')).fontFamily,
        weight: getComputedStyle(document.querySelector('#ymo-home-heading')).fontWeight,
        navigation: document.querySelector('#ymo-navigation-inner').getBoundingClientRect().toJSON(),
        links: [...document.querySelectorAll('#ymo-navigation-inner > a')].filter(link => link.getClientRects().length).map(link => link.getBoundingClientRect().toJSON()),
      }));
      assert.equal(geometry.overflow, false, width + ': no page overflow');
      assert.ok(geometry.fonts.some(font => font.includes('Be Vietnam Pro')), width + ': actual brand font loaded');
      assert.ok(geometry.fonts.some(font => font.includes('MaterialDesignIcons')), width + ': actual icon font loaded');
      assert.match(geometry.family, /Be Vietnam Pro/);
      assert.equal(geometry.weight, '800');
      if (width >= 1024) {
        assert.ok(Math.abs(geometry.navigation.left - (width - geometry.navigation.width) / 2) <= 1, width + ': header centered in viewport');
        assert.equal(geometry.links.length, 4);
        assert.ok(geometry.links.every(link => Math.abs(link.width - geometry.links[0].width) <= 1), width + ': menu cells evenly spaced');
      }
      await page.getByRole('combobox', { name: 'Điểm đón', exact: true }).fill('Trường Sĩ quan Lục quân 2');
      checkField(await fieldGeometry(page, 'Điểm đón'), width + ': pointer focus');
      await page.getByRole('radio', { name: 'Xe máy', exact: true }).focus();
      await page.keyboard.press('Tab');
      assert.equal(await page.getByRole('combobox', { name: 'Điểm đón', exact: true }).evaluate(input => input === document.activeElement), true);
      checkField(await fieldGeometry(page, 'Điểm đón'), width + ': keyboard focus');
      await page.keyboard.press('Shift+Tab');
      assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'solid', width + ': keyboard ring on controls retained');
      await page.getByRole('combobox', { name: 'Điểm đón', exact: true }).click();
      await page.screenshot({ path: path.join(output, 'home-focus-' + width + '.png') });
      await page.goto(origin + '/booking', { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: 'Chỉnh sửa điểm đón và điểm đến', exact: true }).click();
      await page.getByRole('combobox', { name: 'Điểm đón mới', exact: true }).click();
      checkField(await fieldGeometry(page, 'Điểm đón mới'), width + ': edit journey focus');
      await page.screenshot({ path: path.join(output, 'booking-edit-' + width + '.png') });
      await page.keyboard.press('Escape');
      await page.screenshot({ path: path.join(output, 'booking-' + width + '.png') });
      assert.deepEqual(errors, [], width + ': console remains clear');
      console.log(width + ': fonts, header alignment, pointer/keyboard focus and journey editor OK');
      await page.close();
    }
    console.log('Screenshots: ' + output);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
