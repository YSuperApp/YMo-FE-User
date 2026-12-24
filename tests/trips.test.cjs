const {test}=require('node:test');
const assert=require('node:assert/strict');
const {decodeTrip,decodeActive,createTripClient}=require('../src/features/trips/trip-client.ts');
const {createApiClient}=require('../src/services/api/client.ts');
const id='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const trip={id,tripCode:'YMO-123',status:'pending-dispatch',version:1,serviceId:'car4',pickupLabel:'Fixture A',destinationLabel:'Fixture B',distanceMeters:6000,durationSeconds:800,amount:82000,currency:'VND',paymentMethod:'cash',paymentStatus:'pending',createdAt:'2026-12-24T01:00:00Z',updatedAt:'2026-12-24T01:00:00Z'};
test('trip contract validates authoritative fare, status, payment and active state',()=>{
 assert.deepEqual(decodeTrip(trip),trip);assert.deepEqual(decodeActive({trip}),trip);assert.equal(decodeActive({trip:null}),null);
 for(const bad of [{amount:-1},{amount:1.25},{currency:'USD'},{paymentMethod:'wallet'},{status:'made-up'},{id:'bad'},{version:0},{serviceId:'car3'}])assert.throws(()=>decodeTrip({...trip,...bad}));
 assert.throws(()=>decodeActive({trip:{...trip,status:'cancelled'}}));
});
test('customer trip client sends only original quote, route, request ID and cash, never client fare',async()=>{
 let calls=[];const input={requestId:id,quoteId:'fixture-opaque-quote',serviceId:'car4',route:{origin:{address:'Fixture A'},destination:{address:'Fixture B'},travelMode:'DRIVE'},pickupLabel:'Fixture A',destinationLabel:'Fixture B',paymentMethod:'cash'};
 const api=createApiClient({baseUrl:'https://api.example.invalid',getAccessToken:()=> 'fixture-bearer',fetch:async(url,opts)=>{
  const path=new URL(url).pathname;calls.push([path,opts.method]);
  assert.equal(new Headers(opts.headers).get('authorization'),'Bearer fixture-bearer');
  if(opts.method==='POST'&&path.endsWith('/trips')) assert.deepEqual(JSON.parse(opts.body),input);
  const response=path.endsWith('/active')?{trip}:path.endsWith('/cancel')?{...trip,status:'cancelled',version:2,paymentStatus:'cancelled'}:trip;
  return new Response(JSON.stringify(response),{status:200});
 }});
 const client=createTripClient(api.request);assert.deepEqual(await client.create(input),trip);assert.deepEqual(await client.active(),trip);
 assert.equal((await client.cancel(id)).status,'cancelled');assert.deepEqual(await client.detail(id),trip);assert.equal(calls.length,4);
});
test('Phase 07 validates owner-only driver summary and arrived state, ignores unrecognized private fields',()=>{
 const driver={name:'Fixture driver',rating:4.8,vehicleBrand:'Fixture brand',vehicleColor:'Blue',licensePlate:'FIXTURE'};
 const assigned={...trip,status:'assigned',version:2,driver,searchUntil:null};
 assert.deepEqual(decodeTrip({...assigned,driver:{...driver,driverSessionId:id}}),assigned);
 assert.equal(decodeActive({trip:{...assigned,status:'arrived'}}).status,'arrived');
 assert.equal(decodeTrip({...trip,status:'searching',searchUntil:'2026-12-24T01:01:00Z'}).searchUntil,'2026-12-24T01:01:00Z');
 for(const bad of [{...assigned,driver:{...driver,rating:6}},{...assigned,driver:{...driver,licensePlate:4}},{...assigned,status:'unmatched'},{...trip,searchUntil:'not a date'}])assert.throws(()=>decodeTrip(bad));
});
test('Phase 07 uses monotonic trip version and never permits cancellation after start',()=>{
 const {canCancelTrip,isPollingTrip,canStartNewTrip,mergeTrip}=require('../src/features/trips/trip-state.ts');
 for(const status of ['pending-dispatch','searching','assigned','arrived'])assert.equal(canCancelTrip({...trip,status}),true);
 for(const status of ['in-progress','completed','unmatched','cancelled'])assert.equal(canCancelTrip({...trip,status}),false);
 for(const status of ['searching','assigned','arrived','in-progress'])assert.equal(isPollingTrip({...trip,status}),true);
 const unmatched={...trip,status:'unmatched',version:3};
 assert.equal(canStartNewTrip(unmatched),true);assert.equal(isPollingTrip(unmatched),false);assert.equal(mergeTrip(unmatched,trip),unmatched);
 assert.equal(mergeTrip(unmatched,{...trip,id:'other',version:5}),unmatched);
});
