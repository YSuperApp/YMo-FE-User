const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { before, after, test } = require('node:test');
const { createApiClient } = require('../src/services/api/client.ts');
const { readBackendHealth } = require('../src/services/health.ts');
let server, origin; const counts = new Map();
before(async () => {
  server = createServer((req, res) => {
    const path = req.url; counts.set(path, (counts.get(path) ?? 0) + 1);
    if (path === '/health') { res.end('Healthy'); return; }
    if (path === '/redirect') { res.writeHead(302, { Location: '/health' }); res.end(); return; }
    if (path === '/retry' && counts.get(path) === 1) { res.writeHead(503, { 'Retry-After': '0' }); res.end('internal details'); return; }
    if (path === '/malformed') { res.end('<not json>'); return; }
    if (path === '/body-timeout') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.flushHeaders(); return; }
    if (path === '/mutation') { res.writeHead(503); res.end(); return; }
    res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ ok: true }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); origin = 'http://127.0.0.1:' + server.address().port;
});
after(async () => { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); });
const api = options => createApiClient({ baseUrl: origin, allowLocalHttp: true, ...options });
const decode = value => { assert.equal(value?.ok, true); return value; };
test('real HTTP health and JSON responses use the shared decoder boundary', async () => {
  assert.deepEqual(await readBackendHealth(api()), { status: 'healthy' });
  assert.deepEqual(await api().request('/json', { decode }), { ok: true });
});
test('real HTTP retry and mutation attempt counts follow client policy', async () => {
  assert.deepEqual(await api().request('/retry', { decode }), { ok: true }); assert.equal(counts.get('/retry'), 2);
  await assert.rejects(api().request('/mutation', { method: 'POST', body: {}, decode }), { kind: 'http', status: 503 }); assert.equal(counts.get('/mutation'), 1);
});
test('real HTTP invalid JSON and an unfinished body are bounded errors', async () => {
  await assert.rejects(api().request('/malformed', { decode }), { kind: 'invalid-response' });
  await assert.rejects(api({ timeoutMs: 100 }).request('/body-timeout', { decode }), { kind: 'timeout' });
});
test('redirects are rejected without following the target or exposing an HTTP body', async () => {
  const before = counts.get('/health'); await assert.rejects(api({ retries: 0 }).request('/redirect', { decode }), { kind: 'network' }); assert.equal(counts.get('/health'), before);
});
test('public cache suppresses real HTTP calls until explicitly invalidated', async () => {
  const a = api(), input = { decode, cacheTtlMs: 1000 }; await a.request('/cache', input); await a.request('/cache', input); assert.equal(counts.get('/cache'), 1);
  a.clearCache(); await a.request('/cache', input); assert.equal(counts.get('/cache'), 2);
});
