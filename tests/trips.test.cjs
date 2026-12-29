const {test}=require('node:test');
const assert=require('node:assert/strict');
const {decodeTrip,decodeActive,createTripClient}=require('../src/features/trips/trip-client.ts');
const {createApiClient}=require('../src/services/api/client.ts');
const id='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const trip={id,tripCode:'YMO-123',status:'pending-dispatch',version:1,serviceId:'car4',pickupLabel:'Fixture A',destinationLabel:'Fixture B',distanceMeters:6000,durationSeconds:800,amount:82000,currency:'VND',paymentMethod:'cash',paymentStatus:'pending',createdAt:'2026-12-24T01:00:00Z',updatedAt:'2026-12-24T01:00:00Z'};

test('scheduled bookings carry a valid pickup timestamp, remain active and can be cancelled',()=>{
 const scheduled={...trip,status:'scheduled',scheduledPickupAt:'2026-12-24T02:00:00Z'};
 assert.deepEqual(decodeActive({trip:scheduled}),scheduled);
 const {canCancelTrip,isPollingTrip}=require('../src/features/trips/trip-state.ts');
 assert.equal(canCancelTrip(scheduled),true);assert.equal(isPollingTrip(scheduled),true);
 for(const bad of [undefined,null,'invalid','2026-12-23T02:00:00Z'])assert.throws(()=>decodeTrip({...scheduled,scheduledPickupAt:bad}));
});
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
test('Phase 08 tracking decodes only assigned fresh GPS, strips internal identifiers and expires using server-relative time',()=>{
 const {decodeTracking,freshDriverPosition,directDistanceMeters}=require('../src/features/trips/trip-tracking.ts');
 const snapshotAt='2026-12-26T02:00:00Z',receivedAt=1_000_000;
 const tracking={pickup:{latitude:10.77,longitude:106.7},destination:{latitude:10.8,longitude:106.72},snapshotAt,
   driverPosition:{latitude:10.771,longitude:106.701,observedAt:'2026-12-26T01:59:55Z',expiresAt:'2026-12-26T02:00:25Z',driverSessionId:id,driverId:id}};
 const decoded=decodeTracking(tracking,receivedAt);
 assert.equal(decoded.driverPosition.expiresAtLocal,receivedAt+25000);
 assert.equal('driverSessionId' in decoded.driverPosition,false);
 assert.ok(freshDriverPosition(decoded,receivedAt+24999));
 assert.equal(freshDriverPosition(decoded,receivedAt+25000),null);
 assert.ok(directDistanceMeters(decoded.pickup,decoded.driverPosition)>100);
 assert.equal(decodeTracking({...tracking,snapshotAt:'2026-12-26T02:00:26Z'},receivedAt).driverPosition,null);
 assert.throws(()=>decodeTracking({...tracking,driverPosition:{...tracking.driverPosition,latitude:91}}));
 const status={...trip,status:'assigned',version:2,tracking};
 assert.ok(decodeTrip(status).tracking.driverPosition);
 assert.throws(()=>decodeTrip({...status,status:'completed'}));
 assert.equal(decodeTrip({...status,tracking:{...tracking,pickup:{latitude:100,longitude:0}}}).tracking,null);
});
test('Phase 08 invalidation is only trip ID/version and tracking snapshots cannot roll back',()=>{
 const {decodeTripChanged}=require('../src/features/trips/trip-realtime.ts');
 const {mergeTrip}=require('../src/features/trips/trip-state.ts');
 assert.deepEqual(decodeTripChanged({tripId:id,version:2,driverSessionId:id}),{tripId:id,version:2});
 for(const invalid of [null,{tripId:'bad',version:2},{tripId:id,version:0},{tripId:id,version:1.5}])assert.equal(decodeTripChanged(invalid),null);
 const tracking={pickup:{latitude:10,longitude:106},destination:{latitude:11,longitude:107},snapshotAt:'2026-12-26T02:00:00Z',driverPosition:null};
 const older={...trip,status:'assigned',version:4,tracking};
 const newer={...older,tracking:{...tracking,snapshotAt:'2026-12-26T02:00:03Z'}};
 assert.equal(mergeTrip(newer,older).tracking,newer.tracking);
 assert.equal(mergeTrip(newer,{...newer,tracking:{...newer.tracking}}).tracking,newer.tracking);
 const ended={...older,status:'completed',version:5,tracking:null};
 assert.equal(mergeTrip(ended,newer),ended);
});
test('Phase 09 receipts preserve trusted amount, recorded payment time and completed driver without private fields',()=>{
 const {decodeLatestCompleted}=require('../src/features/trips/trip-client.ts');
 const driver={name:'Fixture driver',rating:4.8,vehicleBrand:'Fixture brand',vehicleColor:'Blue',licensePlate:'FIXTURE'};
 const completedAt='2026-12-24T01:15:00Z';
 const receipt={completedAt,paidAt:completedAt,driver};
 const end={...trip,status:'completed',paymentStatus:'paid',updatedAt:completedAt,version:5,driver:null,receipt};
 assert.deepEqual(decodeTrip({...end,receipt:{...receipt,driver:{...driver,driverSessionId:id},amount:1}}),end);
 assert.deepEqual(decodeLatestCompleted({trip:end}),end);assert.equal(decodeLatestCompleted({trip:null}),null);
 assert.throws(()=>decodeLatestCompleted({trip}));
 for(const bad of [{...receipt,paidAt:null},{...receipt,paidAt:'not a date'},{...receipt,paidAt:'2026-12-24T01:16:00Z'},{...receipt,completedAt:'2026-12-23T01:00:00Z'}])
   assert.equal(decodeTrip({...end,receipt:bad}).receipt,null);
 assert.equal(decodeTrip({...trip,receipt}).receipt,null);
 assert.equal(decodeTrip({...end,paymentStatus:'pending'}).receipt,null);
 assert.equal(decodeTrip({...end,paymentStatus:'pending',receipt:{...receipt,paidAt:null}}).receipt.paidAt,null);
});
test('recent completed receipt lookup is owner-authenticated and GET-only',async()=>{
 const client=createTripClient(createApiClient({baseUrl:'https://api.example.invalid',getAccessToken:()=> 'fixture-bearer',fetch:async(url,opts)=>{
  assert.equal(new URL(url).pathname,'/api/customer/trips/latest-completed');
  assert.equal(opts.method,'GET');assert.equal(new Headers(opts.headers).get('authorization'),'Bearer fixture-bearer');
  return new Response(JSON.stringify({trip:null}),{status:200});
 }}).request);
 assert.equal(await client.latestCompleted(),null);
});

test('tracking presentation focuses on the correct leg and hides stale GPS with server-relative age',()=>{
 const {decodeTracking}=require('../src/features/trips/trip-tracking.ts');
 const {trackingPresentation,isTrackingStage}=require('../src/features/trips/tracking-presentation.ts');
 const now=1000000;
 const tracking=decodeTracking({pickup:{latitude:10.77,longitude:106.7},destination:{latitude:10.80,longitude:106.73},snapshotAt:'2026-12-26T02:00:00Z',driverPosition:{latitude:10.771,longitude:106.701,observedAt:'2026-12-26T01:59:55Z',expiresAt:'2026-12-26T02:00:25Z'}},now);
 for(const stage of ['assigned','arrived','in-progress'])assert.equal(isTrackingStage(stage),true);
 for(const stage of ['searching','completed','cancelled','unmatched'])assert.equal(isTrackingStage(stage),false);
 const assigned=trackingPresentation('assigned',tracking,now);
 assert.equal(assigned.target.point,tracking.pickup);assert.equal(assigned.signal,'fresh');assert.equal(assigned.ageSeconds,5);assert.ok(assigned.distance>100&&assigned.distance<200);
 assert.equal(trackingPresentation('arrived',tracking,now).target.point,tracking.pickup);
 const ride=trackingPresentation('in-progress',tracking,now+8000);
 assert.equal(ride.target.point,tracking.destination);assert.equal(ride.ageSeconds,13);assert.ok(ride.distance>4000);
 const expired=trackingPresentation('assigned',tracking,now+25000);
 assert.equal(expired.signal,'expired');assert.equal(expired.distance,null);assert.equal(expired.position,null);assert.equal(expired.ageSeconds,null);
 assert.equal(trackingPresentation('assigned',{...tracking,driverPosition:null},now).signal,'unavailable');
});

test('OSM GPS-only tracking is restricted to known DEV host and API, never SDK or other production hosts',()=>{
 const {rawDriverMapAllowed}=require('../src/features/trips/raw-driver-map-policy.ts');
 const dev='https://ymo-be-devt.onrender.com';
 for(const host of ['ymo-fe-user.vercel.app','localhost','127.0.0.1'])assert.equal(rawDriverMapAllowed(dev,host,undefined,'embed'),true);
 for(const api of [undefined,'https://api.example.com','https://ymo-be-devt.onrender.com.evil.example','https://ymo-be-devt.onrender.com@evil.example','http://ymo-be-devt.onrender.com'])assert.equal(rawDriverMapAllowed(api,'ymo-fe-user.vercel.app',undefined,'embed'),false);
 for(const host of ['ymo.example.com','ymo-fe-user.vercel.app.evil.example','foo.vercel.app'])assert.equal(rawDriverMapAllowed(dev,host,undefined,'embed'),false);
 assert.equal(rawDriverMapAllowed(dev,'ymo-fe-user.vercel.app','off','embed'),false);
 assert.equal(rawDriverMapAllowed(dev,'ymo-fe-user.vercel.app',undefined,'sdk'),false);
});

test('driver rating payload validates stars, optional 500 character comment, no caller driver id',()=>{
 const {ratingInput,decodeRating}=require('../src/features/trips/rating-model.ts');
 const date='2026-12-24T01:16:00Z';
 for(const n of [0,6,1.5,NaN])assert.equal(ratingInput(n,'x'),null);
 assert.equal(ratingInput(5,'x'.repeat(501)),null);
 assert.deepEqual(ratingInput(3,'  '),{stars:3,comment:null});
 assert.deepEqual(ratingInput(4,'  tốt  '),{stars:4,comment:'tốt'});
 assert.deepEqual(decodeRating({stars:5,comment:null,createdAt:date,driverId:id}),{stars:5,comment:null,createdAt:date});
 for(const v of [{stars:0,comment:null,createdAt:date},{stars:3,comment:'x'.repeat(501),createdAt:date},{stars:4,comment:null,createdAt:'bad'}])assert.throws(()=>decodeRating(v));
});
test('only verified completed paid receipt can expose rating; malformed rating never removes receipt',()=>{
 const completedAt='2026-12-24T01:15:00Z';
 const base={...trip,status:'completed',paymentStatus:'paid',updatedAt:completedAt,version:5,receipt:{completedAt,paidAt:completedAt,driver:null}};
 assert.equal(decodeTrip({...base,receipt:{...base.receipt,canRate:true,rating:null}}).receipt.canRate,true);
 const rating={stars:4,comment:'Tốt',createdAt:'2026-12-24T01:16:00Z'};
 const reviewed=decodeTrip({...base,receipt:{...base.receipt,canRate:false,rating}}).receipt;
 assert.deepEqual(reviewed.rating,rating);assert.equal(reviewed.canRate,false);
 for(const invalid of [{canRate:true,rating},{canRate:false,rating:{...rating,stars:7}},{canRate:false,rating:{...rating,createdAt:'2026-12-24T01:00:00Z'}}]){
  const receipt=decodeTrip({...base,receipt:{...base.receipt,...invalid}}).receipt;
  assert.equal(receipt.paidAt,completedAt);assert.equal(receipt.canRate,false);assert.equal(receipt.rating,null);
 }
 const unpaid=decodeTrip({...base,paymentStatus:'pending',receipt:{...base.receipt,paidAt:null,canRate:true,rating:null}}).receipt;
 assert.equal(unpaid.canRate,false);assert.equal(unpaid.paidAt,null);
});
test('rating client submits the owned trip id, 1-5 stars and comment only',async()=>{
 const {createTripClient}=require('../src/features/trips/trip-client.ts');
 const input={stars:5,comment:null};let submitted;
 const client=createTripClient(async(path,options)=>{submitted={path,method:options.method,body:options.body};return options.decode({stars:5,comment:null,createdAt:'2026-12-24T01:16:00Z'});});
 const result=await client.rate(id,input);
 assert.deepEqual(submitted,{path:'/api/customer/trips/'+id+'/rating',method:'POST',body:input});assert.equal(result.stars,5);
});
