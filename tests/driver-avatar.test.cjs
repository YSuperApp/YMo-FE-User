const {test}=require('node:test'),assert=require('node:assert/strict');
const {decodeDriverAvatar,readDriverAvatar}=require('../src/features/trips/driver-avatar-client.ts');
const {decodeTrip}=require('../src/features/trips/trip-client.ts');
const {createApiClient}=require('../src/services/api/client.ts');
const id='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
test('avatar accepts bounded raster data and credential-free HTTPS only',()=>{
 for(const uri of ['data:image/png;base64,AQID','data:image/jpeg;base64,AQID','data:image/webp;base64,AQID','https://example.test/avatar.png'])assert.equal(decodeDriverAvatar({uri}),uri);
 for(const uri of ['data:image/svg+xml;base64,AQID','data:text/html;base64,AQID','http://example.test/a.png','https://user:secret@example.test/a','file:///private/a','drivers/private/avatar.png','https://example.test/\nphoto','data:image/png;base64,<invalid>','x'.repeat(14_000_001),null])assert.throws(()=>decodeDriverAvatar({uri}));
});
test('driver avatar uses the authenticated trip endpoint without a storage key or persisted cache',async()=>{
 let calls=0;const controller=new AbortController();
 const api=createApiClient({baseUrl:'https://api.example.invalid',getAccessToken:()=> 'fixture-token',fetch:async(url,options)=>{
  calls++;assert.equal(new URL(url).pathname,'/api/customer/trips/'+id+'/driver-avatar');assert.equal(options.method,'GET');assert.equal(options.cache,'no-store');assert.equal(new Headers(options.headers).get('authorization'),'Bearer fixture-token');
  return new Response(JSON.stringify({uri:'data:image/png;base64,AQID'}));
 }});
 assert.equal(await readDriverAvatar(api.request,id,controller.signal),'data:image/png;base64,AQID');
 assert.throws(()=>readDriverAvatar(api.request,'bad/id',controller.signal));assert.equal(calls,1);
});
test('driver photo availability is additive and invalid optional metadata never loses the trip',()=>{
 const driver={name:'Fixture Driver',rating:4,vehicleBrand:'Honda',vehicleColor:'Blue',licensePlate:'TEST'};
 const trip={id,tripCode:'YMO-123',status:'assigned',version:2,serviceId:'car4',pickupLabel:'Fixture A',destinationLabel:'Fixture B',distanceMeters:6000,durationSeconds:800,amount:82000,currency:'VND',paymentMethod:'cash',paymentStatus:'pending',createdAt:'2026-12-24T01:00:00Z',updatedAt:'2026-12-24T01:00:00Z',driver};
 assert.equal(decodeTrip({...trip,driver:{...driver,hasAvatar:true}}).driver.hasAvatar,true);
 assert.equal(decodeTrip(trip).driver.hasAvatar,undefined);
 assert.equal(decodeTrip({...trip,driver:{...driver,hasAvatar:'yes'}}).driver.hasAvatar,undefined);
});
