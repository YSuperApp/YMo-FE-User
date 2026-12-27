const assert = require('node:assert/strict');
const { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } = require('node:fs');
const ts = require('typescript');
const { createServer } = require('node:http');
const path = require('node:path');
const { before, after, test } = require('node:test');

let stage;
let server;
let baseUrl;

before(async () => {
  // Exercise the emitted Node function with no TypeScript source-tree loader.
  const root = process.cwd();
  mkdirSync(path.join(root, '.expo'), {recursive: true});
  stage = mkdtempSync(path.join(root, '.expo/vercel-runtime-'));
  mkdirSync(path.join(stage, 'api'));
  const output = ts.transpileModule(readFileSync(path.join(root, 'api/index.ts'), 'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, esModuleInterop: true, target: ts.ScriptTarget.ES2022}
  }).outputText;
  assert.doesNotMatch(output, /require\(["'][^"']+\.ts["']\)/);
  writeFileSync(path.join(stage, 'api/index.js'), output);
  const handler = require(path.join(stage, 'api/index.js')).default;
  server = createServer((req, res) => {
    handler(req, res).catch(() => {
      res.statusCode = 500;
      res.end('SSR handler failed');
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = 'http://127.0.0.1:' + server.address().port;
});

after(async () => {
  if (server) {
    server.closeAllConnections();
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
  if (stage) rmSync(stage, {recursive: true, force: true});
});

for (const route of ['/', '/explore', '/booking', '/history', '/account', '/?source=deep-link', '/explore?source=deep-link', '/booking?source=deep-link', '/history?source=deep-link', '/account?source=deep-link']) {
  test('Vercel SSR handler renders direct request to ' + route, async () => {
    const response = await fetch(baseUrl + route);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/html/);
    const html = await response.text();
    assert.match(html, /<html[\s>]/i);
    const expectedHeading = route.startsWith('/explore') ? 'Mỗi hành trình, một lựa chọn.' : route.startsWith('/booking') ? 'Xác nhận đặt xe' : route.startsWith('/history') ? 'Lịch sử chuyến' : route.startsWith('/account') ? 'Quyền riêng tư &amp; vị trí' : 'Đặt xe nhanh chóng';
    assert.ok(html.includes(expectedHeading), 'A direct link must render its destination screen');
    if (route.startsWith('/history')) assert.ok(html.includes('Đăng nhập để xem lịch sử'));
    if (route.startsWith('/account')) {assert.ok(html.includes('Kiểm tra quyền vị trí'));assert.ok(!html.includes('aria-label="Tên hiển thị"'));}
    assert.match(html, /role="main"/);
    const activePath = new URL(route, baseUrl).pathname;
    const activeLinks = [...html.matchAll(/<a\b[^>]*aria-current="page"[^>]*>/g)].map(match => match[0]);
    assert.equal(activeLinks.length, 1, 'Exactly one navigation destination must be current');
    assert.ok(activeLinks[0].includes('href="' + activePath + '"'), 'The current tab must match the requested route');
    assert.match(html, /<html[^>]*lang="vi"/);
    assert.match(html, /<a\b[^>]*href="\/"/);
    assert.match(html, /<a\b[^>]*href="\/explore"/);
    // Slot style arrays once rendered indexed CSS and crashed browser hydration.
    assert.doesNotMatch(html, /style="[^"]*\[object Object\]/);
    const scriptPaths = [...html.matchAll(/src="([^"?]+\.js)(?:[^" ]*)"/g)].map((match) => match[1]);
    assert.ok(scriptPaths.length > 0, 'SSR must reference the exported JavaScript bundle');
    for (const source of scriptPaths) {
      const assetPath = new URL(source, baseUrl).pathname;
      assert.ok(existsSync(path.join(process.cwd(), 'dist/client', assetPath)), 'Missing exported script: ' + assetPath);
    }
  });
}

for (const route of ['/__baseline_route_does_not_exist__', '/missing/nested?source=deep-link']) {
  test('Vercel SSR handler preserves an unknown-route 404: ' + route, async () => {
    const response = await fetch(baseUrl + route);
    assert.equal(response.status, 404);
    const html = await response.text();
    assert.ok(html.includes('Không tìm thấy trang'));
    assert.ok(html.includes('Về trang chủ'));
  });
}

test('Vercel SSR handler supports HEAD without a response body', async () => {
  const response = await fetch(baseUrl + '/', { method: 'HEAD' });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '');
});
