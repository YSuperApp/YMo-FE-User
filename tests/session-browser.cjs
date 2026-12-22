// Opt-in DEV UAT. No trace/HAR/video, credential output, browser profile or storage inspection.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.YMO_PLAYWRIGHT_MODULE || 'playwright');
const origin = 'https://ymo-fe-user.vercel.app';
const backend = 'https://ymo-be-devt.onrender.com';
const output = path.resolve(process.env.YMO_BROWSER_OUTPUT_DIR || '.expo/session-browser');
const credentialFile = process.env.YMO_DEV_CREDENTIAL_FILE;
let stage = 'setup', browser, context, page, credential, needsCleanup = false;
const checks = [], responses = [], screenshots = [];
let unexpectedConsoleErrors = 0, expectedConsoleErrors = 0, pageErrors = 0;
function check(name, value, details) {
  checks.push({ name, passed: !!value, ...(details ? { details } : {}) });
  if (!value) throw Error(name);
}
async function settle() { await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))); }
async function openForm() {
  const open = page.getByRole('button', { name: 'Dùng tài khoản thử nghiệm', exact: true });
  if (await open.isVisible()) await open.click();
  await page.getByRole('textbox', { name: 'Tài khoản thử nghiệm', exact: true }).waitFor();
}
async function submit(account, secret) {
  await openForm();
  await page.getByRole('textbox', { name: 'Tài khoản thử nghiệm', exact: true }).fill(account);
  await page.getByLabel('Mật khẩu thử nghiệm', { exact: true }).fill(secret);
  const response = page.waitForResponse(r => r.url() === backend + '/api/customer/dev-session' && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Kết nối phiên thử nghiệm', exact: true }).click();
  return response;
}
async function login() {
  const result = await submit(credential.Account, credential.Secret);
  check('real browser DEV login200', result.status() === 200);
  needsCleanup = true;
  await page.getByRole('heading', { name: 'Phiên thử nghiệm đang hoạt động', exact: true }).waitFor();
}
async function logout() {
  const response = page.waitForResponse(r => r.url() === backend + '/api/customer/dev-session/logout');
  await page.getByRole('button', { name: 'Kết thúc phiên thử nghiệm', exact: true }).click();
  const result = await response; check('browser logout204', result.status() === 204);
  needsCleanup = false;
  await page.getByRole('heading', { name: 'Bạn đang ở chế độ khách', exact: true }).waitFor();
}
async function capture(name) {
  const file = name + '.png';
  await page.screenshot({ path: path.join(output, file), fullPage: false }); screenshots.push(file);
}
async function cleanup() {
  if (!needsCleanup || !credential) return;
  // Recover a dedicated test-account session lost by reload/offline, then revoke it. Never print body/token.
  try {
    const response = await fetch(backend + '/api/customer/dev-session', { method: 'POST',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ account: credential.Account, secret: credential.Secret }), signal: AbortSignal.timeout(15000) });
    if (!response.ok) return;
    const grant = await response.json();
    const revoked = await fetch(backend + '/api/customer/dev-session/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + grant.accessToken }, signal: AbortSignal.timeout(15000) });
    if (revoked.status === 204) needsCleanup = false;
  } catch { /* Report cleanup state only; never print private request/response data. */ }
}
(async () => {
  if (!credentialFile) throw Error('Explicit private credential path required');
  credential = JSON.parse(fs.readFileSync(credentialFile, 'utf8'));
  fs.mkdirSync(output, { recursive: true });
  browser = await chromium.launch({ headless: true, executablePath: process.env.YMO_CHROME_EXECUTABLE || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
  page = await context.newPage(); page.setDefaultTimeout(20000);
  page.on('pageerror', () => { pageErrors++; });
  page.on('console', message => { if (message.type() !== 'error') return;
    if (/401|ERR_INTERNET_DISCONNECTED/.test(message.text())) expectedConsoleErrors++; else unexpectedConsoleErrors++;
  });
  page.on('response', response => { if (response.url().startsWith(backend + '/api/customer/')) responses.push({ path: new URL(response.url()).pathname, status: response.status() }); });
  stage = 'Guest and empty form';
  await page.goto(origin + '/account?source=session-browser-uat', { waitUntil: 'networkidle', timeout: 60000 });
  await page.getByRole('heading', { name: 'Bạn đang ở chế độ khách', exact: true }).waitFor();
  await openForm(); check('empty form disabled', await page.getByRole('button', { name: 'Kết nối phiên thử nghiệm', exact: true }).isDisabled());
  check('password input masked', await page.getByLabel('Mật khẩu thử nghiệm', { exact: true }).getAttribute('type') === 'password');
  stage = 'responsive form';
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 }); await settle();
    const result = await page.evaluate(() => ({ width: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth,
      inputs: [...document.querySelectorAll('input')].map(el => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, height: r.height }; }) }));
    check('responsive form ' + width, result.width === width && !result.overflow && result.inputs.length === 2 && result.inputs.every(r => r.left >= 0 && r.right <= width && r.height >= 48), result);
    await page.getByRole('button', { name: 'Kết nối phiên thử nghiệm', exact: true }).scrollIntoViewIfNeeded(); await capture('form-light-' + width);
  }
  await page.emulateMedia({ colorScheme: 'dark' }); await settle(); await capture('form-dark-1440');
  await page.emulateMedia({ colorScheme: 'light' });
  stage = 'keyboard and invalid credential';
  await page.getByRole('textbox', { name: 'Tài khoản thử nghiệm', exact: true }).fill('synthetic-invalid-account');
  await page.keyboard.press('Tab');
  check('keyboard reaches password', await page.getByLabel('Mật khẩu thử nghiệm', { exact: true }).evaluate(el => el === document.activeElement));
  await page.getByLabel('Mật khẩu thử nghiệm', { exact: true }).fill('synthetic-ui-only');
  await page.keyboard.press('Tab');
  check('keyboard reaches submit', await page.getByRole('button', { name: 'Kết nối phiên thử nghiệm', exact: true }).evaluate(el => el === document.activeElement));
  const rejected = await submit('synthetic-invalid-account', 'synthetic-ui-only');
  check('invalid credential401', rejected.status() === 401);
  await page.getByText('Thông tin tài khoản thử nghiệm không hợp lệ.', { exact: true }).waitFor();
  check('secret cleared after submit', await page.getByLabel('Mật khẩu thử nghiệm', { exact: true }).inputValue() === '');
  stage = 'valid browser session'; await login();
  const labels = await page.getByLabel('Phiên thử nghiệm đang hoạt động', { exact: true }).all();
  check('header follows active session', (await Promise.all(labels.map(label => label.isVisible()))).some(Boolean)); await capture('active-desktop');
  await page.getByRole('link', { name: 'Khám phá dịch vụ', exact: true }).click();
  await page.getByRole('heading', { name: 'Mỗi hành trình, một lựa chọn.', exact: true }).waitFor();
  await page.getByRole('link', { name: 'Trang chủ', exact: true }).click();
  await page.getByRole('link', { name: 'Tài khoản', exact: true }).click();
  await page.getByRole('heading', { name: 'Phiên thử nghiệm đang hoạt động', exact: true }).waitFor();
  check('session survives route navigation', true); await logout();
  stage = 'cold reload and re-login'; await login();
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Bạn đang ở chế độ khách', exact: true }).waitFor(); check('cold reload restores Guest', true);
  await login();
  stage = 'real five-minute expiry'; console.log('Waiting for actual 300-second DEV session expiry; no clock override.');
  await page.getByText('Phiên thử nghiệm đã hết hạn. Vui lòng kết nối lại.', { exact: true }).waitFor({ timeout: 330000 });
  await page.getByRole('heading', { name: 'Bạn đang ở chế độ khách', exact: true }).waitFor(); needsCleanup = false;
  check('actual session expiry returns Guest', true); await capture('expired-desktop');
  stage = 'offline logout and recovery'; await login(); await context.setOffline(true);
  await page.getByRole('button', { name: 'Kết thúc phiên thử nghiệm', exact: true }).click();
  await page.getByRole('heading', { name: 'Bạn đang ở chế độ khách', exact: true }).waitFor(); check('offline logout clears local access', true);
  await context.setOffline(false); await login(); await logout();
  check('no runtime page errors', pageErrors === 0); check('no unexpected console errors', unexpectedConsoleErrors === 0);
  const evidence = { time: new Date().toISOString(), appOrigin: origin, backendOrigin: backend,
    feCommit: process.env.YMO_FE_COMMIT || null, mode: 'Real DEV browser UAT; fresh headless Chrome profile; no mock/clock override',
    checks, responses, screenshots, expectedConsoleErrors, pageErrors, unexpectedConsoleErrors };
  fs.writeFileSync(path.join(output, 'browser-results.json'), JSON.stringify(evidence, null, 2) + '\n');
  console.log('PASS ' + checks.length + ' browser checks; screenshots and sanitized evidence saved.');
})().catch(() => { console.error('FAILED browser session verification at stage: ' + stage); process.exitCode = 1; })
  .finally(async () => { await cleanup(); if (needsCleanup) { console.error('DEV session cleanup pending server expiry; no credentials printed.'); process.exitCode = 1; }
    if (browser) await browser.close(); });
