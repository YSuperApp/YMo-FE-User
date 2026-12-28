const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const { isMapPoint } = require('../src/features/maps/map-model.ts');
const { googleMapEmbedUrl, GoogleMapEmbedUrl } = require('../src/features/maps/google-map-embed.ts');
const { journeyMapRoute, journeyEmbedMapRoute } = require('../src/features/booking/booking-model.ts');
const { drawGoogleRoute } = require('../src/features/maps/google-map-route.ts');

const flush = () => new Promise(resolve => setImmediate(resolve));

test('coarse GPS stays silent and never replaces an address with an inaccurate coordinate', async () => {
  for (const accuracy of [null, NaN, Infinity, -1, 1800, 8]) {
    const state=[],refs=[],located=[];let stateIndex=0,refIndex=0;
    const exports={};
    const modules={
      react:{useState(initial){const index=stateIndex++;if(!(index in state))state[index]=initial;
        return[state[index],value=>{state[index]=value;}];},
        useRef(initial){return refs[refIndex++]??={current:initial};},useEffect:effect=>effect()},
      'expo-location':{Accuracy:{High:'high'},requestForegroundPermissionsAsync:async()=>({granted:true}),
        getCurrentPositionAsync:async()=>({coords:{latitude:10.77,longitude:106.7,accuracy}})},
      './map-model':{isMapPoint},
    };
    const code=ts.transpileModule(fs.readFileSync('src/features/maps/use-map-location.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
    vm.runInNewContext(code,{exports,require:name=>modules[name],setTimeout,clearTimeout});
    const render=()=>{stateIndex=0;refIndex=0;return exports.useMapLocation(point=>located.push(point),'GPS ready');};
    await render().locate();
    const result=render();
    assert.equal(result.locating,false);
    assert.equal(located.length,accuracy===8?1:0);
    assert.equal(result.message,accuracy===8?'GPS ready':'');
  }
});
function routeFixture(computeRoutes) {
  const bounds = [], drawn = [], statuses = [], requests = [];
  const map = {fitBounds(value) {bounds.push(value);}};
  const maps = {Circle:class {setMap() {}}, importLibrary:async () => ({Route:{computeRoutes:request => {requests.push(request); return computeRoutes();}}})};
  const result = {path:[{lat:10,lng:106},{lat:12,lng:105},{lat:11,lng:107}], createPolylines:() => [{setMap:map => drawn.push(map)}]};
  return {map, maps, result, bounds, drawn, statuses, requests};
}

test('SDK draws the road path, fits its bends and removes it when the journey changes', async () => {
  const f = routeFixture(async () => ({routes:[f.result]}));
  const stop = drawGoogleRoute(f.maps, f.map, {origin:'FPT HCM',destination:{latitude:10.7,longitude:106.7}}, s => f.statuses.push(s));
  await flush();
  assert.equal(f.requests[0].origin, 'FPT HCM');
  assert.deepEqual(f.requests[0].destination, {lat:10.7,lng:106.7});
  assert.deepEqual(f.statuses, ['loading','ready']); assert.equal(f.drawn[0], f.map);
  assert.deepEqual(f.bounds, [{north:12,south:10,east:107,west:105}]);
  stop(); assert.equal(f.drawn.at(-1), null);
});

test('late SDK route results are ignored after the addresses change', async () => {
  let reply; const f = routeFixture(() => new Promise(resolve => {reply = resolve;}));
  const stop = drawGoogleRoute(f.maps, f.map, {origin:'Old pickup',destination:'Old destination'}, s => f.statuses.push(s));
  await flush(); stop(); reply({routes:[f.result]}); await flush();
  assert.deepEqual(f.drawn, []); assert.deepEqual(f.bounds, []); assert.deepEqual(f.statuses, ['loading']);
});

test('no route or a denied provider reports a route error without drawing a fake line', async () => {
  for (const compute of [async () => ({routes:[]}), async () => {throw new Error('provider detail');}]) {
    const f = routeFixture(compute);
    const stop = drawGoogleRoute(f.maps, f.map, {origin:'Pickup',destination:'Destination'}, s => f.statuses.push(s));
    await flush(); assert.deepEqual(f.statuses, ['loading','error']); assert.deepEqual(f.drawn, []); stop();
  }
});

test('a real booking requests directions for both addresses instead of the fixed city map', () => {
  const route = journeyMapRoute({pickup:'Đại học FPT HCM', destination:'Đại học Tôn Đức Thắng Hồ Chí Minh', isExample:false});
  const url = new URL(googleMapEmbedUrl('fixture-key', route));
  assert.equal(url.pathname, '/maps/embed/v1/directions');
  assert.equal(url.searchParams.get('origin'), 'Đại học FPT HCM');
  assert.equal(url.searchParams.get('destination'), 'Đại học Tôn Đức Thắng Hồ Chí Minh');
  assert.equal(url.searchParams.get('mode'), 'driving');
  assert.equal(url.searchParams.get('language'), 'vi');
  assert.notEqual(url.href, GoogleMapEmbedUrl);
});

test('route prefers selected coordinates, invalidates edited ones and never routes example data', () => {
  const pickupPlace = {latitude:10.84, longitude:106.81, label:'FPT'};
  const draft = {pickup:'FPT', destination:'Tôn Đức Thắng', isExample:false, pickupPlace};
  assert.equal(new URL(googleMapEmbedUrl('fixture', journeyMapRoute(draft))).searchParams.get('origin'), '10.84,106.81');
  assert.equal(journeyMapRoute({...draft,pickup:'New address'}).origin, 'New address');
  assert.equal(journeyMapRoute({...draft,isExample:true}), undefined);
  assert.equal(journeyMapRoute(null), undefined);
  assert.equal(journeyMapRoute({...draft,destination:' '}), undefined);
  assert.equal(googleMapEmbedUrl(undefined), GoogleMapEmbedUrl);
  assert.equal(googleMapEmbedUrl(undefined, journeyMapRoute(draft)), null);
});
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

test('an SDK authorization failure after script readiness is sticky across reopened pickers', async () => {
  const {api,context,scripts}=loader();
  const result=api.loadGoogleMaps('fixture-key');
  context.window.google={maps:{Map:class{}, Circle:class{}}};
  context.window.__ymoGoogleMapsReady(); await result;
  context.window.gm_authFailure();
  await assert.rejects(api.loadGoogleMaps('fixture-key'),/MAP_UNAVAILABLE/);
  assert.equal(scripts.length,1);
});

test('embed uses exact selected Place IDs, while GPS and edited text preserve their own identity', () => {
  const pickupPlace = {latitude:10.84,longitude:106.81,label:'FPT',source:'search',placeId:'ChIJ-test-fpt'};
  const destinationPlace = {latitude:10.73,longitude:106.70,label:'TDT',source:'map',placeId:'nearby-poi'};
  const draft = {pickup:'FPT',destination:'TDT',isExample:false,pickupPlace,destinationPlace};
  const params = new URL(googleMapEmbedUrl('fixture', journeyEmbedMapRoute(draft))).searchParams;
  assert.equal(params.get('origin'),'place_id:ChIJ-test-fpt');
  assert.equal(params.get('destination'),'10.73,106.7');
  assert.equal(journeyEmbedMapRoute({...draft,pickup:'Changed'}).origin,'Changed');
  assert.equal(journeyEmbedMapRoute({...draft,pickupPlace:{...pickupPlace,source:'gps'}}).origin.latitude,10.84);
  assert.equal(journeyEmbedMapRoute({...draft,isExample:true}),undefined);
});
