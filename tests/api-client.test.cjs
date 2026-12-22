const assert = require('node:assert/strict');
const { test } = require('node:test');
const { apiOrigin, apiUrl } = require('../src/services/api/config.ts');
const { PublicResponseCache } = require('../src/services/api/cache.ts');
test('API configuration rejects unsafe origins and escaping request URLs', () => {
  for (const value of [undefined, '', 'http://example.com', 'https://user:secret@example.com', 'https://example.com/api', 'https://example.com?x=1']) assert.throws(() => apiOrigin(value), { kind: 'configuration' });
  assert.equal(apiOrigin('https://api.example.com/'), 'https://api.example.com');
  assert.equal(apiOrigin('http://127.0.0.1:1234', true), 'http://127.0.0.1:1234');
  for (const value of ['//other.example/path', 'https://other.example', '/path#fragment', '/\\other.example']) assert.throws(() => apiUrl('https://api.example.com', value), { kind: 'configuration' });
  assert.equal(apiUrl('https://api.example.com', '/health?x=1'), 'https://api.example.com/health?x=1');
});
test('public cache expires, evicts oldest entries and clears without persistent storage', () => {
  let now = 0; const cache = new PublicResponseCache(2, () => now);
  cache.set('a', '1', 10); cache.set('b', '2', 10); cache.set('c', '3', 10);
  assert.equal(cache.get('a'), undefined); assert.equal(cache.get('b'), '2');
  now = 10; assert.equal(cache.get('b'), undefined); cache.set('d', '4', 10); cache.clear(); assert.equal(cache.get('d'), undefined);
});

const { createApiClient } = require('../src/services/api/client.ts');
const { ApiError } = require('../src/services/api/errors.ts');
const { readBackendHealth } = require('../src/services/health.ts');
const identity = value => value;
const json = (value, init) => new Response(JSON.stringify(value), init);
const client = (send, options = {}) => createApiClient({ baseUrl: 'https://api.example.com', fetch: send, ...options });

test('typed health decoder accepts only the existing text contract', async () => {
  assert.deepEqual(await readBackendHealth(client(async () => new Response('Healthy'))), { status: 'healthy' });
  await assert.rejects(readBackendHealth(client(async () => new Response('Unhealthy'))), { kind: 'invalid-response' });
});
test('requests omit cookies, reject redirects and add JSON headers only with a body', async () => {
  const api = client(async (url, init) => {
    assert.equal(url, 'https://api.example.com/resource'); assert.equal(init.credentials, 'omit'); assert.equal(init.redirect, 'error');
    assert.equal(init.cache, 'no-store'); assert.equal(init.headers.get('Content-Type'), 'application/json'); assert.equal(init.body, '{"id":1}');
    return json({ id: 1 });
  });
  assert.deepEqual(await api.request('/resource', { method: 'POST', body: { id: 1 }, decode: identity }), { id: 1 });
});
test('malformed JSON and decoder rejection become safe invalid-response errors', async () => {
  await assert.rejects(client(async () => new Response('<private html>')).request('/x', { decode: identity }), { kind: 'invalid-response' });
  await assert.rejects(client(async () => json({})).request('/x', { decode() { throw Error('sensitive decoder details'); } }), error => error.kind === 'invalid-response' && !error.message.includes('sensitive'));
});
test('204 is explicitly decoded as undefined', async () => {
  assert.equal(await client(async () => new Response(null, { status: 204 })).request('/x', { method: 'DELETE', decode: value => value }), undefined);
});
test('HTTP error payloads never leak into display errors and authorization failures never retry', async () => {
  for (const status of [400, 401, 403, 409, 422, 500]) {
    let calls = 0; const api = client(async () => { calls++; return new Response('private-token-and-stack', { status }); });
    await assert.rejects(api.request('/x', { decode: identity }), error => error instanceof ApiError && error.kind === 'http' && error.status === status && !JSON.stringify(error).includes('private-token'));
    assert.equal(calls, 1);
  }
});
test('only transient GET failures retry with a bounded attempt count', async () => {
  let calls = 0; const api = client(async () => ++calls === 1 ? new Response(null, { status: 503, headers: { 'Retry-After': '0' } }) : json({ ok: true }));
  assert.deepEqual(await api.request('/x', { decode: identity }), { ok: true }); assert.equal(calls, 2);
  calls = 0; await assert.rejects(client(async () => { calls++; throw Error('network internals'); }).request('/x', { decode: identity }), { kind: 'network' }); assert.equal(calls, 2);
});
test('mutations do not retry network or service errors', async () => {
  for (const send of [() => { throw Error(); }, () => new Response(null, { status: 503 })]) {
    let calls = 0; await assert.rejects(client(async () => { calls++; return send(); }).request('/x', { method: 'POST', body: {}, decode: identity })); assert.equal(calls, 1);
  }
});
test('long Retry-After is respected by declining an automatic retry', async () => {
  let calls = 0; await assert.rejects(client(async () => { calls++; return new Response(null, { status: 429, headers: { 'Retry-After': '60' } }); }).request('/x', { decode: identity }), { status: 429 }); assert.equal(calls, 1);
});
test('deadline bounds fetch and body reads even when transport ignores abort', async () => {
  const api = client(() => new Promise(() => {}), { timeoutMs: 20 });
  await assert.rejects(api.request('/x', { decode: identity }), { kind: 'timeout' });
  const body = new ReadableStream({ start() {} });
  await assert.rejects(client(async () => new Response(body), { timeoutMs: 20 }).request('/x', { decode: identity }), { kind: 'timeout' });
});
test('already aborted and in-flight cancellation have distinct errors', async () => {
  const stop = new AbortController(); stop.abort(); let calls = 0;
  await assert.rejects(client(async () => { calls++; return json({}); }).request('/x', { signal: stop.signal, decode: identity }), { kind: 'cancelled' }); assert.equal(calls, 0);
  const running = new AbortController(); const pending = client(() => new Promise(() => {})).request('/x', { signal: running.signal, decode: identity }); running.abort(); await assert.rejects(pending, { kind: 'cancelled' });
});
test('deadline includes the session token provider and sends no request after timeout', async () => {
  let calls = 0; const api = client(async () => { calls++; return json({}); }, { timeoutMs: 20, getAccessToken: () => new Promise(() => {}) });
  await assert.rejects(api.request('/x', { decode: identity }), { kind: 'timeout' }); assert.equal(calls, 0);
});
test('cache is opt-in, isolated, decoded afresh, and invalidated by mutations', async () => {
  let calls = 0; const api = client(async () => json({ count: ++calls }));
  await api.request('/x', { decode: identity }); await api.request('/x', { decode: identity }); assert.equal(calls, 2);
  const input = { cacheTtlMs: 1000, decode: identity }; const first = await api.request('/x', input); first.count = -1;
  assert.equal((await api.request('/x', input)).count, 3); assert.equal(calls, 3);
  await api.request('/x', { method: 'POST', decode: identity }); await api.request('/x', input); assert.equal(calls, 5);
  api.clearCache(); await api.request('/x', input); assert.equal(calls, 6);
});
test('private/no-store responses and all token-provider clients bypass public cache', async () => {
  for (const directive of ['private', 'no-store', 'no-cache']) {
    let calls = 0; const api = client(async () => { calls++; return json({}, { headers: { 'Cache-Control': directive } }); });
    await api.request('/x', { cacheTtlMs: 1000, decode: identity }); await api.request('/x', { cacheTtlMs: 1000, decode: identity }); assert.equal(calls, 2);
  }
  let token = 'SYNTHETIC_A'; const seen = []; const api = client(async (_, init) => { seen.push(init.headers.get('Authorization')); return json({}); }, { getAccessToken: () => token });
  await api.request('/x', { cacheTtlMs: 1000, decode: identity }); token = 'SYNTHETIC_B'; await api.request('/x', { cacheTtlMs: 1000, decode: identity });
  assert.deepEqual(seen, ['Bearer SYNTHETIC_A', 'Bearer SYNTHETIC_B']);
});
test('clearCache prevents an older in-flight response from repopulating the cache', async () => {
  let finish; let calls = 0; const api = client(() => ++calls === 1 ? new Promise(resolve => { finish = resolve; }) : Promise.resolve(json({ fresh: true })));
  const input = { cacheTtlMs: 1000, decode: identity }; const old = api.request('/x', input); await Promise.resolve(); api.clearCache(); finish(json({ fresh: false })); await old;
  assert.deepEqual(await api.request('/x', input), { fresh: true }); assert.equal(calls, 2);
});
test('a new client cannot read another client cache', async () => {
  const input = { cacheTtlMs: 1000, decode: identity };
  await client(async () => json({ owner: 'A' })).request('/x', input);
  assert.deepEqual(await client(async () => json({ owner: 'B' })).request('/x', input), { owner: 'B' });
});
test('invalid request options fail before transport and stricter cache age expires old entries', async () => {
  let calls = 0; const api = client(async () => { calls++; return json({}); });
  for (const input of [{ method: 'GET', body: {} }, { cacheTtlMs: -1 }, { cacheTtlMs: Infinity }]) await assert.rejects(api.request('/x', { ...input, decode: identity }), { kind: 'configuration' });
  assert.equal(calls, 0); assert.throws(() => client(async () => json({}), { retries: 0.5 }), { kind: 'configuration' });
  let now = 0; const cache = new PublicResponseCache(2, () => now); cache.set('x', 'old', 1000); now = 100; assert.equal(cache.get('x', 50), undefined);
});

test('401 clears public entries and configuration is read lazily from the environment', async t => {
  let calls = 0; const api = client(async url => { calls++; return url.endsWith('/denied') ? new Response(null, { status: 401 }) : json({}); });
  const input = { decode: identity, cacheTtlMs: 1000 }; await api.request('/x', input); await assert.rejects(api.request('/denied', { decode: identity }), { status: 401 }); await api.request('/x', input); assert.equal(calls, 3);
  const previousUrl = process.env.EXPO_PUBLIC_API_BASE_URL, previousMode = process.env.NODE_ENV;
  t.after(() => { for (const [key, value] of [['EXPO_PUBLIC_API_BASE_URL', previousUrl], ['NODE_ENV', previousMode]]) if (value === undefined) delete process.env[key]; else process.env[key] = value; });
  const { createAppApiClient } = require('../src/services/api/index.ts');
  delete process.env.EXPO_PUBLIC_API_BASE_URL; assert.throws(() => createAppApiClient(), { kind: 'configuration' });
  process.env.EXPO_PUBLIC_API_BASE_URL = 'http://127.0.0.1:1234'; process.env.NODE_ENV = 'production'; assert.throws(() => createAppApiClient(), { kind: 'configuration' });
  process.env.NODE_ENV = 'development'; assert.ok(createAppApiClient());
});

test('finishing with an HTTP error aborts any unread transport body', async () => {
  let signal; const api = client(async (_, input) => { signal = input.signal; return new Response(new ReadableStream({ start() {} }), { status: 500 }); });
  await assert.rejects(api.request('/x', { decode: identity }), { status: 500 }); assert.equal(signal.aborted, true);
});

test('public cache separates content negotiation by response type', async () => {
  let calls = 0; const api = client(async (_, init) => { calls++; return init.headers.get('Accept') === 'text/plain' ? new Response('plain') : json({ ok: true }); });
  const input = { cacheTtlMs: 1000, decode: identity };
  assert.equal(await api.request('/x', { ...input, responseType: 'text' }), 'plain');
  assert.deepEqual(await api.request('/x', input), { ok: true }); assert.equal(calls, 2);
});
