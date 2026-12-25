const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createApiClient } = require('../src/services/api/client.ts');
const { createRouteClient } = require('../src/features/routes/route-client.ts');
const { routeRequest, routeMatchesConfirmedStops, decodeRoute, decodePolyline, formatRouteDistance, formatRouteDuration } = require('../src/features/routes/route-model.ts');
const { ExampleJourney } = require('../src/features/booking/booking-model.ts');
const encoded = '_p~iF~ps|U_ulLnnqC_mqNvxq`@';
const draft = { pickup:'Public A',destination:'Public B',vehicleId:'motorbike',isExample:false,
  pickupPlace:{latitude:10.8,longitude:106.7,label:'Public A',placeId:'id',source:'search',address:'Public A address'}, destinationPlace:{latitude:10.81,longitude:106.72,label:'Public B',placeId:'id-b',source:'search',address:'Public B address'} };
const response = {route:{travelMode:'TWO_WHEELER',distanceMeters:12345,durationSeconds:1560,encodedPolyline:encoded}};

test('route contract prioritizes confirmed coordinates, strips provider labels and maps vehicle modes', () => {
  assert.deepEqual(routeRequest(draft),{origin:{latitude:10.8,longitude:106.7},destination:{latitude:10.81,longitude:106.72},travelMode:'TWO_WHEELER'});
  assert.deepEqual(routeRequest({...draft,vehicleId:'car4'}), routeRequest({...draft,vehicleId:'car7'}));
  assert.equal(routeRequest({...draft,vehicleId:'car7'}).travelMode,'DRIVE');
  assert.equal(routeRequest({...draft,pickup:'Edited'}),null);
  assert.equal(routeRequest({...draft,pickupPlace:undefined}),null);
  assert.equal(routeRequest({...draft,destinationPlace:undefined}),null);
  assert.equal(routeRequest({...draft,destination:'Public A'}),null);
  assert.equal(routeRequest(ExampleJourney),null);
});
test('valid provider polyline decodes exact points; malformed paths and oversized responses fail', () => {
  assert.deepEqual(decodePolyline(encoded),[{latitude:38.5,longitude:-120.2},{latitude:40.7,longitude:-120.95},{latitude:43.252,longitude:-126.453}]);
  for(const value of ['','???','_'.repeat(30),'@@@@!','?'.repeat(100001),'??~zzzzzzzzz?']) assert.throws(()=>decodePolyline(value));
});
test('typed result accepts valid route, no route and rejects bad provider values/mode', () => {
  assert.equal(decodeRoute(response,'TWO_WHEELER').distanceMeters,12345);
  assert.equal(decodeRoute({route:null},'DRIVE'),null);
  for(const change of [{travelMode:'DRIVE'},{distanceMeters:0},{distanceMeters:1.5},{durationSeconds:-1},{durationSeconds:999999},{encodedPolyline:'oops'}])
    assert.throws(()=>decodeRoute({route:{...response.route,...change}},'TWO_WHEELER'));
  assert.throws(()=>decodeRoute({},'DRIVE'));
  assert.equal(formatRouteDistance(450),'450 m'); assert.equal(formatRouteDistance(12345),'12,3 km');
  assert.equal(formatRouteDuration(61),'2 phút'); assert.equal(formatRouteDuration(3660),'1 giờ 1 phút');
});
test('route preview uses POST, no secrets or coordinates in URL and no automatic retry', async () => {
  let calls=0;
  const input=routeRequest(draft);
  const api=createApiClient({baseUrl:'https://api.example.invalid',fetch:async(url,options)=>{
    calls++;assert.equal(url,'https://api.example.invalid/api/customer/routes/preview');assert.equal(options.method,'POST');
    assert.deepEqual(JSON.parse(options.body),input);assert.equal(options.headers.has('Authorization'),false);
    return new Response(JSON.stringify(response),{status:200});
  }});
  const route=await createRouteClient(api).preview(input);
  assert.equal(route.durationSeconds,1560);assert.equal(calls,1);
  const denied=createApiClient({baseUrl:'https://api.example.invalid',fetch:async()=>{calls++;return new Response('{}',{status:503})}});
  await assert.rejects(createRouteClient(denied).preview(input), e=>e.status===503);
  assert.equal(calls,2);
});

test('the incident: identical-looking names cannot route independently, and mismatched provider endpoints or implausible distance are rejected', () => {
  const request=routeRequest(draft);
  const valid={travelMode:'TWO_WHEELER',distanceMeters:4200,durationSeconds:700,path:[request.origin, request.destination]};
  assert.equal(routeMatchesConfirmedStops(valid,request),true);
  assert.equal(routeMatchesConfirmedStops({...valid,distanceMeters:1635400},request),false);
  assert.equal(routeMatchesConfirmedStops({...valid,path:[{latitude:21.03,longitude:105.8},request.destination],distanceMeters:1635400},request),false);
  assert.equal(routeMatchesConfirmedStops({...valid,path:[request.destination,request.origin]},request),false);
  // Do not reject a genuinely long, explicitly selected trip just for its length.
  const far={latitude:21.03,longitude:105.8};
  assert.equal(routeMatchesConfirmedStops({...valid,distanceMeters:1635400,path:[request.origin,far]},{...request,destination:far}),true);
});
