const {test}=require('node:test'),assert=require('node:assert/strict');
const {normalizeSupportMessage,decodeSupportReceipt,decodeSupportList}=require('../src/features/support/support-model.ts');
const {createSupportClient}=require('../src/features/support/support-client.ts');
const {decodeCancellation}=require('../src/features/trips/trip-cancellation.ts');
const {createApiClient}=require('../src/services/api/client.ts');
const {decodeTrip}=require('../src/features/trips/trip-client.ts');
const id='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',date='2026-12-26T01:20:00Z';
const receipt={requestId:id,category:'technical',createdAt:date};
test('support text bounds and invisible/control character rejection',()=>{
 assert.equal(normalizeSupportMessage('  Lỗi thử nghiệm  '),'Lỗi thử nghiệm');
 for(const bad of ['abcd','     ','a'.repeat(1001),'Lỗi\u202e giả','Lỗi\u0000 giả'])assert.throws(()=>normalizeSupportMessage(bad));
 assert.equal(normalizeSupportMessage('Lỗi\nMô tả'),'Lỗi\nMô tả');
});
test('support receipt strips private fields, rejects malformed categories and duplicate entries',()=>{
 assert.deepEqual(decodeSupportReceipt({...receipt,owner:'secret',message:'private'}),receipt);
 assert.deepEqual(decodeSupportList([receipt]),[receipt]);
 for(const bad of [[receipt,receipt],Array(21).fill(receipt),[{...receipt,category:'unknown'}]])assert.throws(()=>decodeSupportList(bad));
});
test('support sends only allowed fields, same request key, no store, bearer; validates echoed receipt',async()=>{
 const bodies=[],api=createApiClient({baseUrl:'https://api.example.invalid',getAccessToken:()=> 'fixture',fetch:async(url,opts)=>{
  assert.equal(new URL(url).pathname,'/api/customer/support');assert.equal(opts.cache,'no-store');
  assert.equal(new Headers(opts.headers).get('authorization'),'Bearer fixture');
  if(opts.method==='GET')return new Response(JSON.stringify([receipt]));
  const body=JSON.parse(opts.body);bodies.push(body);return new Response(JSON.stringify(receipt));
 }});
 const client=createSupportClient(api.request),input={requestId:id,tripId:null,category:'technical',message:'  Lỗi thử nghiệm  ',owner:'spoofed'};
 await client.submit(input);await client.submit(input);await client.list();
 assert.deepEqual(bodies,[{requestId:id,tripId:null,category:'technical',message:'Lỗi thử nghiệm'},{requestId:id,tripId:null,category:'technical',message:'Lỗi thử nghiệm'}]);
 assert.throws(()=>client.submit({...input,tripId:'../../other'}));assert.equal(bodies.length,2);
 await assert.rejects(client.submit({...input,category:'payment'}));
});
test('only cancelled trips expose whitelist cancellation actor and actual timestamp',()=>{
 const createdAt='2026-12-26T01:00:00Z';
 assert.deepEqual(decodeCancellation({actor:'driver',cancelledAt:date,reason:'private'},createdAt),{actor:'driver',cancelledAt:date});
 assert.equal(decodeCancellation({actor:'other',cancelledAt:date},createdAt),null);
 assert.equal(decodeCancellation({actor:'driver',cancelledAt:'2026-12-25T00:00:00Z'},createdAt),null);
 const trip={id,tripCode:'FIXTURE',status:'cancelled',version:2,serviceId:'car4',pickupLabel:'A',destinationLabel:'B',distanceMeters:100,durationSeconds:20,amount:28000,currency:'VND',paymentMethod:'cash',paymentStatus:'cancelled',createdAt,updatedAt:date,cancellation:{actor:'customer',cancelledAt:date}};
 assert.deepEqual(decodeTrip(trip).cancellation,trip.cancellation);
 assert.equal(decodeTrip({...trip,status:'completed'}).cancellation,null);
});
