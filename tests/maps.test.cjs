const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const { isMapPoint } = require('../src/features/maps/map-model.ts');
function loader(browser = true) {
  const scripts = [], timers = [], context = { exports: {}, URL, Promise, Set,
    setTimeout(fn) { timers.push(fn); return timers.length; }, clearTimeout() {} };
  if (browser) {
    context.window = {};
    context.document = {
      createElement() { return { remove() { this.removed = true; } }; },
      querySelector() { return { nonce: 'fixture-nonce' }; },
      head: { appendChild(script) { scripts.push(script); } },
    };
  }
  const source = fs.readFileSync(require.resolve('../src/features/maps/google-maps-loader.web.ts'), 'utf8');
  vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, context);
  return { api: context.exports, context, scripts, timers };
}
test('coordinate boundary rejects NaN, Infinity, strings and out-of-range provider data', () => {
  for (const value of [null, {}, [], { latitude: '10', longitude: 106 },
    { latitude: NaN, longitude: 106 }, { latitude: 10, longitude: Infinity },
    { latitude: 90.001, longitude: 0 }, { latitude: 0, longitude: -180.001 }]) assert.equal(isMapPoint(value), false);
  for (const value of [{ latitude: 0, longitude: 0 }, { latitude: -90, longitude: 180 }]) assert.equal(isMapPoint(value), true);
});
test('SSR and missing configuration fail before a script is requested', async () => {
  const ssr = loader(false); await assert.rejects(ssr.api.loadGoogleMaps('fixture-key'), /MAP_NOT_CONFIGURED/);
  const web = loader(); await assert.rejects(web.api.loadGoogleMaps('  '), /MAP_NOT_CONFIGURED/);
  assert.equal(web.scripts.length, 0);
});
test('concurrent mounts share one fixed-origin script and preserve CSP nonce', async () => {
  const { api, scripts, context } = loader();
  const first = api.loadGoogleMaps('fixture-key'); const second = api.loadGoogleMaps('fixture-key');
  assert.equal(first, second); assert.equal(scripts.length, 1);
  const url = new URL(scripts[0].src);
  assert.equal(url.origin, 'https://maps.googleapis.com'); assert.equal(url.pathname, '/maps/api/js');
  assert.equal(url.searchParams.get('key'), 'fixture-key'); assert.equal(scripts[0].nonce, 'fixture-nonce');
  const maps = { Map: class {}, Circle: class {} }; context.window.google = { maps };
  context.window.__ymoGoogleMapsReady(); assert.equal(await first, maps);
  assert.equal(context.window.__ymoGoogleMapsReady, undefined);
});
test('network failure returns a safe error and never automatically retries', async () => {
  const { api, scripts } = loader(); const result = api.loadGoogleMaps('fixture-private-value');
  scripts[0].onerror(); await assert.rejects(result, error => error.message === 'MAP_UNAVAILABLE' && !error.message.includes('private'));
  await assert.rejects(api.loadGoogleMaps('fixture-private-value'), /MAP_UNAVAILABLE/);
  assert.equal(scripts.length, 1); assert.equal(scripts[0].removed, true);
});
test('timeout is bounded, removes the failed script and clears callback', async () => {
  const { api, scripts, timers, context } = loader();const result = api.loadGoogleMaps('fixture-key');
  timers[0](); await assert.rejects(result, /MAP_UNAVAILABLE/);
  assert.equal(scripts[0].removed, true); assert.equal(context.window.__ymoGoogleMapsReady, undefined);
});
test('Google auth failure reaches active subscribers without exposing a provider response', async () => {
  const { api, context } = loader(); let events = 0;
  const unsubscribe = api.onGoogleMapsFailure(() => events++);
  const result = api.loadGoogleMaps('fixture-key'); context.window.gm_authFailure();
  await assert.rejects(result, /MAP_UNAVAILABLE/); assert.equal(events, 1);
  unsubscribe(); context.window.gm_authFailure(); assert.equal(events, 1);
});
