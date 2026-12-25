const assert=require('node:assert/strict');
const {test}=require('node:test');
const {createServer}=require('node:http');
const {resolveWebMapConfig,webMapPresentation}=require('../src/features/maps/web-map-config.ts');
const {googleMapEmbedUrl}=require('../src/features/maps/google-map-embed.ts');
const {decodeGeocodingV4,createReverseGeocodingHandler,ReverseGeocodePath}=require('../server/reverse-geocoding-v4.cjs');
const {createWebReverseGeocoder}=require('../src/features/places/web-reverse-geocoding.ts');
const {createPlacesClient}=require('../src/features/places/places-client.ts');
const {createApiClient}=require('../src/services/api/client.ts');
const point={latitude:10.84077,longitude:106.81004};
const sample={results:[{placeId:'test-reference-id',formattedAddress:'Địa chỉ tham chiếu thử nghiệm',location:{latitude:10.1,longitude:106.1}}]};
const enabled={GOOGLE_GEOCODING_PROVIDER:'demo-v4',GOOGLE_GEOCODING_API_KEY:'synthetic-secret',VERCEL_ENV:'preview'};

test('maps keys are independent with backward-compatible default and no SDK key in Embed',()=>{
 const legacy=resolveWebMapConfig({legacyKey:' legacy '});
 assert.deepEqual(legacy,{mode:'embed',interactiveKey:'legacy',embedKey:'legacy'});
 const split=resolveWebMapConfig({mode:'auto',legacyKey:'legacy',interactiveKey:'demo',embedKey:'embed'});
 assert.deepEqual(split,{mode:'auto',interactiveKey:'demo',embedKey:'embed'});
 const url=googleMapEmbedUrl(split.embedKey,{origin:point,destination:{latitude:10.7,longitude:106.7}});
 assert.equal(new URL(url).searchParams.get('key'),'embed');
 assert.equal(resolveWebMapConfig({interactiveKey:'demo'}).embedKey,undefined);
 assert.equal(resolveWebMapConfig({legacyKey:'legacy',interactiveKey:'demo'}).embedKey,'legacy');
});
test('auto falls back to Embed on SDK failure; point selection never uses read-only Embed',()=>{
 assert.equal(webMapPresentation('auto',false,false),'sdk');
 assert.equal(webMapPresentation('auto',false,true),'embed');
 assert.equal(webMapPresentation('auto',true,true),'sdk');
 assert.equal(webMapPresentation('embed',true,false),'sdk');
 assert.equal(webMapPresentation('sdk',false,true),'sdk');
 assert.equal(webMapPresentation('embed',false,false),'embed');
});
test('v4 reference address conversion never moves the confirmed coordinate',()=>{
 assert.deepEqual(decodeGeocodingV4(sample,point),{...point,placeId:'test-reference-id',address:'Địa chỉ tham chiếu thử nghiệm'});
 assert.equal(decodeGeocodingV4({},point),null);
 assert.equal(decodeGeocodingV4({results:[]},point),null);
 assert.equal(decodeGeocodingV4({results:[{formattedAddress:'No place ID'}]},point),null);
 assert.throws(()=>decodeGeocodingV4({results:'not an array'},point));
});

async function serverFixture(t,opts={}){
 const calls=[];
 const server=createServer(createReverseGeocodingHandler({env:opts.env??enabled,now:opts.now,
   fetch:opts.fetch??(async (url,init)=>{calls.push({url:new URL(url),init});return Response.json(sample);})}));
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>{server.closeAllConnections();return new Promise(resolve=>server.close(resolve));});
 const origin='http://127.0.0.1:'+server.address().port;
 const post=(data=point,extra={})=>fetch(origin+ReverseGeocodePath,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...extra.headers},body:JSON.stringify(data),...Object.fromEntries(Object.entries(extra).filter(([k])=>k!=='headers'))});
 return {calls,post,origin};
}
test('same-origin DEV adapter makes a single bounded v4 GET; key is header-only and reply no-store',async t=>{
 const {calls,post}=await serverFixture(t);
 const res=await post();
 assert.equal(res.status,200);assert.match(res.headers.get('cache-control'),/no-store/);
 const json=await res.json();assert.deepEqual(json,{location:{...point,placeId:'test-reference-id',address:'Địa chỉ tham chiếu thử nghiệm'}});
 assert.equal(calls.length,1);
 const {url,init}=calls[0];
 assert.equal(url.origin,'https://geocode.googleapis.com');
 assert.equal(url.pathname,'/v4/geocode/location');
 assert.equal(url.searchParams.get('location.latitude'),String(point.latitude));
 assert.equal(url.searchParams.get('location.longitude'),String(point.longitude));
 assert.equal(url.searchParams.get('languageCode'),'vi');
 assert.equal(url.searchParams.has('key'),false);
 assert.equal(init.method,'GET');assert.equal(init.headers['X-Goog-Api-Key'],'synthetic-secret');
 assert.equal(init.headers['X-Goog-FieldMask'],'results.placeId,results.formattedAddress');
 assert.equal(init.redirect,'error');assert.ok(init.signal);
 assert.doesNotMatch(JSON.stringify(json),/synthetic-secret/);
});
test('no calls on disabled, missing key or Vercel Production configuration',async t=>{
 for(const env of [{}, {...enabled,GOOGLE_GEOCODING_API_KEY:''}, {...enabled,VERCEL_ENV:'production'}, {...enabled,VERCEL_ENV:undefined}]){
  const {post,calls}=await serverFixture(t,{env});assert.equal((await post()).status,503);assert.equal(calls.length,0);
 }
});
test('rejects cross-origin, non-POST, bad content type, invalid and oversized coordinates before provider',async t=>{
 const {post,origin,calls}=await serverFixture(t);
 assert.equal((await post(point,{headers:{Origin:'https://example.invalid'}})).status,403);
 assert.equal((await post(point,{headers:{'Sec-Fetch-Site':'cross-site'}})).status,403);
 assert.equal((await fetch(origin+ReverseGeocodePath)).status,405);
 assert.equal((await post(point,{headers:{'Content-Type':'text/plain'}})).status,415);
 for(const value of [{latitude:91,longitude:10},{latitude:'10',longitude:106},{latitude:10,longitude:106,other:'x'},null])assert.equal((await post(value)).status,400);
 assert.equal((await post({latitude:10,longitude:106,oversized:'x'.repeat(1100)})).status,400);
 assert.equal(calls.length,0);
});
test('provider quota/auth/network errors are sanitized; no retries or paid-key fallback',async t=>{
 for(const code of [429,403,503,'network']){
  let calls=0;const {post}=await serverFixture(t,{fetch:async()=>{calls++;if(code==='network')throw Error('private error');return new Response('secret provider error',{status:code});}});
  const res=await post();assert.equal(res.status,code===429?429:503);
  assert.doesNotMatch(await res.text(),/private|secret/);assert.equal(calls,1);
 }
});
test('per-instance limit stops provider calls after 100 attempts until UTC day changes',async t=>{
 let day=Date.UTC(2026,11,25,1);
 const {post,calls}=await serverFixture(t,{now:()=>day});
 for(let i=0;i<100;i++)assert.equal((await post()).status,200);
 assert.equal((await post()).status,429);assert.equal(calls.length,100);
 day+=86400000;
 assert.equal((await post()).status,200);assert.equal(calls.length,101);
});
test('Web v4 overrides only reverse; Place search/details unchanged and provider failure never falls back',async()=>{
 const backendCalls=[],webCalls=[];
 const api=createApiClient({baseUrl:'https://api.example.invalid',fetch:async(url,init)=>{
  backendCalls.push(new URL(url).pathname);
  return Response.json(url.endsWith('/autocomplete')?{suggestions:[]}:{...point,placeId:'fixture',address:'Test'});
 }});
 const reverse=createWebReverseGeocoder(async(url,init)=>{webCalls.push({url,body:JSON.parse(init.body)});return new Response('{}',{status:429});});
 const client=createPlacesClient(api,reverse);
 await client.search('test','session');await client.details('fixture','session');
 await assert.rejects(client.reverse(point),error=>error.status===429);
 assert.deepEqual(backendCalls,['/api/customer/places/autocomplete','/api/customer/places/details']);
 assert.deepEqual(webCalls,[{url:ReverseGeocodePath,body:point}]);
 const ok=createWebReverseGeocoder(async()=>Response.json({location:{...point,placeId:'fixture',address:'Test'}}));
 assert.deepEqual(await ok(point),{...point,placeId:'fixture',address:'Test'});
 const abort=new AbortController();abort.abort();
 await assert.rejects(ok(point,abort.signal),e=>e.kind==='cancelled');
});
