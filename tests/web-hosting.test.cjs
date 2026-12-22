const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const { createServer } = require('node:http');
const path = require('node:path');
const { before, after, test } = require('node:test');

const handler = require('../api/index.ts').default;
let server;
let baseUrl;

before(async () => {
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
});

for (const route of ['/', '/explore']) {
  test('Vercel SSR handler renders direct request to ' + route, async () => {
    const response = await fetch(baseUrl + route);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/html/);
    const html = await response.text();
    assert.match(html, /<html[\s>]/i);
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

test('Vercel SSR handler preserves an unknown-route 404', async () => {
  const response = await fetch(baseUrl + '/__baseline_route_does_not_exist__');
  assert.equal(response.status, 404);
});

test('Vercel SSR handler supports HEAD without a response body', async () => {
  const response = await fetch(baseUrl + '/', { method: 'HEAD' });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '');
});
