const assert = require('node:assert/strict');
const { test } = require('node:test');
const { decodeSuggestions, decodeLocation, decodeReverse, selectionMatches, currentLocationSelection } = require('../src/features/places/places-model.ts');
const { journeyMapPoints, journeyMapRoute, ExampleJourney } = require('../src/features/booking/booking-model.ts');
const { createPlacesClient } = require('../src/features/places/places-client.ts');
const { createApiClient } = require('../src/services/api/client.ts');
const point = { placeId: 'fixture', address: 'Public landmark', label: 'Public landmark', source: 'search', latitude: 10, longitude: 106 };
test('untrusted suggestions reject malformed and oversized results', () => {
  for (const bad of [null, {}, { suggestions: null }, { suggestions: [null] }, { suggestions: [{placeId:'',label:'x'}] }, { suggestions: Array(11).fill({placeId:'x',label:'X'}) }]) assert.throws(() => decodeSuggestions(bad));
  assert.deepEqual(decodeSuggestions({suggestions:[]}), []);
  assert.equal(decodeSuggestions({suggestions:[{placeId:'x',label:'a'.repeat(201)}]})[0].label.length,200);
});
test('details and reverse validate coordinates, null and required address fields', () => {
  assert.equal(decodeLocation(point).latitude,10);
  assert.equal(decodeReverse({location:null}),null);
  for(const bad of [null, {}, {...point,latitude:91}, {...point,longitude:Infinity}, {...point,address:''}, {...point,placeId:null}]) assert.throws(()=>decodeLocation(bad));
  assert.throws(()=>decodeReverse({}));
});
test('manual edits invalidate old points and example labels never create coordinates', () => {
  const draft={pickup:point.label,destination:'Other',vehicleId:'motorbike',isExample:false,pickupPlace:point};
  assert.equal(journeyMapPoints(draft).pickupPoint, point);
  assert.equal(journeyMapPoints({...draft,pickup:'New manual address'}).pickupPoint,undefined);
  assert.equal(journeyMapPoints({...ExampleJourney,pickupPlace:{...point,label:ExampleJourney.pickup}}).pickupPoint,undefined);
  assert.equal(selectionMatches(' '+point.label+' ',point),true);
  assert.deepEqual(journeyMapPoints(null),{pickupPoint:undefined,destinationPoint:undefined});
});
test('selected GPS coordinates survive absent reverse address without an invented place ID',()=>{
  const gps=currentLocationSelection(point);
  assert.deepEqual(gps,{latitude:10,longitude:106,placeId:null,address:null,label:'Vị trí hiện tại',source:'gps'});
  const draft={pickup:gps.label,destination:'Other',vehicleId:'motorbike',isExample:false,pickupPlace:gps,destinationPlace:{...point,label:'Other',latitude:10.01}};
  assert.deepEqual(journeyMapRoute(draft).origin,{latitude:10,longitude:106});
  assert.equal(journeyMapRoute({...draft,pickup:'Changed'}),undefined);
  assert.equal(selectionMatches(gps.label,gps),true);
  assert.equal(selectionMatches('Changed',gps),false);
});
test('lookups use POST bodies, omit credentials and never put searches or coordinates in URL',async()=>{
  const calls=[]; const replies=[{suggestions:[{placeId:'fixture',label:point.label}]},point,{location:point}];
  const api=createApiClient({baseUrl:'https://api.example.com',fetch:async(url,input)=>{calls.push({url,input});return Response.json(replies.shift());}});
  const places=createPlacesClient(api); const token='00000000-0000-4000-8000-000000000001';
  await places.search('  Public landmark  ',token);await places.details('fixture',token);await places.reverse(point);
  assert.equal(calls.length,3);
  for(const call of calls){assert.equal(call.input.method,'POST');assert.equal(call.input.credentials,'omit');assert.equal(call.input.cache,'no-store');assert.equal(new URL(call.url).search,'');assert.equal(call.input.headers.has('Authorization'),false);}
  assert.equal(JSON.parse(calls[0].input.body).query,point.label);
  assert.equal(JSON.parse(calls[1].input.body).sessionToken,token);
  assert.deepEqual(JSON.parse(calls[2].input.body),{latitude:10,longitude:106});
});
test('unavailable or denied lookups never automatically retry',async()=>{
 for(const status of [403,429,503]){let count=0;const places=createPlacesClient(createApiClient({baseUrl:'https://api.example.com',fetch:async()=>{count++;return new Response('private provider detail',{status});}}));await assert.rejects(places.search('Public','fixture'),error=>error.status===status&&!error.message.includes('private'));assert.equal(count,1);}
});
test('aborted search fails before transport',async()=>{
 let count=0;const places=createPlacesClient(createApiClient({baseUrl:'https://api.example.com',fetch:async()=>{count++;return Response.json({suggestions:[]});}}));const controller=new AbortController();controller.abort();await assert.rejects(places.search('Public','fixture',controller.signal),error=>error.kind==='cancelled');assert.equal(count,0);
});

test('missing API configuration is deferred until lookup, allowing SSR and manual entry',async()=>{let called=0;const client=createPlacesClient(()=>{called++;throw new Error('configuration unavailable');});assert.equal(called,0);await assert.rejects(client.search('Public','fixture'),/configuration unavailable/);assert.equal(called,1);});
