const {test}=require('node:test'),assert=require('node:assert/strict');
const {decodeHistoryPage,decodeHistoryDetail,historyRebookDraft,appendHistory}=require('../src/features/history/history-model.ts');
const {createHistoryClient}=require('../src/features/history/history-client.ts');
const {createApiClient}=require('../src/services/api/client.ts');
const {createBookingStore}=require('../src/features/booking/booking-draft-storage.ts');
const {routeRequest}=require('../src/features/routes/route-model.ts');
const id='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',id2='bbbbbbbb-bbbb-cccc-dddd-eeeeeeeeeeee';
const item={id,tripCode:'YMO-HISTORY',status:'completed',serviceId:'car4',pickupLabel:'Fixture old pickup',destinationLabel:'Fixture old destination',amount:84000,currency:'VND',paymentStatus:'paid',createdAt:'2026-12-26T01:00:00Z'};
const trip={...item,version:5,updatedAt:'2026-12-26T01:20:00Z',distanceMeters:6000,durationSeconds:800,paymentMethod:'cash',driver:null,tracking:null,receipt:{completedAt:'2026-12-26T01:20:00Z',paidAt:'2026-12-26T01:20:00Z',driver:null,canRate:false,rating:null}};
const stops={pickup:{latitude:10.77,longitude:106.7},destination:{latitude:10.81,longitude:106.72}};
const detail={trip,rebook:stops};
test('history validates minimal terminal summaries, duplicate ids, bounded pages and cursor',()=>{
 assert.deepEqual(decodeHistoryPage({items:[{...item,driverSessionId:id,quoteId:'private'}],nextCursor:null}),{items:[item],nextCursor:null});
 assert.deepEqual(decodeHistoryPage({items:[],nextCursor:null}),{items:[],nextCursor:null});
 for(const bad of [
  {items:[{...item,status:'searching'}],nextCursor:null},{items:[{...item,amount:-1}],nextCursor:null},
  {items:[{...item,paymentStatus:'other'}],nextCursor:null},{items:[item,item],nextCursor:null},
  {items:[item],nextCursor:'bad'},{items:[],nextCursor:'123:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'}
 ])assert.throws(()=>decodeHistoryPage(bad));
 assert.deepEqual(appendHistory([item],[item,{...item,id:id2}]).map(x=>x.id),[id,id2]);
});
test('history detail validates matching terminal id and finite distinct exact prior stops',()=>{
 assert.deepEqual(decodeHistoryDetail({...detail,rebook:{pickup:{...stops.pickup,driverId:id},destination:stops.destination}},id),detail);
 assert.throws(()=>decodeHistoryDetail(detail,id2));
 assert.throws(()=>decodeHistoryDetail({trip:{...trip,status:'searching',receipt:null},rebook:stops},id));
 assert.throws(()=>decodeHistoryDetail({trip,rebook:{pickup:{latitude:91,longitude:0},destination:stops.destination}},id));
 assert.throws(()=>decodeHistoryDetail({trip,rebook:{pickup:stops.pickup,destination:stops.pickup}},id));
 assert.equal(historyRebookDraft(decodeHistoryDetail({trip,rebook:null},id)),null);
});
test('rebook is a draft of the exact stops and vehicle only; fresh route not reused fare or quote',()=>{
 const draft=historyRebookDraft(decodeHistoryDetail(detail,id));
 assert.deepEqual(Object.keys(draft).sort(),['destination','destinationPlace','isExample','pickup','pickupPlace','vehicleId']);
 assert.equal(draft.vehicleId,'car4');
 assert.deepEqual(routeRequest(draft),{origin:stops.pickup,destination:stops.destination,travelMode:'DRIVE'});
 assert.equal(draft.pickupPlace.source,'map');
 for(const key of ['amount','quoteId','id','receipt','driver'])assert.equal(key in draft,false);
});
test('private rebook draft and edits are never persisted and cleared on logout or owner change',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const store=createBookingStore(()=>storage,()=>1000),draft=historyRebookDraft(detail);
 store.restore();store.setDraft(draft);assert.equal(data.size,1);
 store.setPrivateDraft(draft,'owner-1');assert.equal(data.size,0);
 store.setDraft(d=>({...d,vehicleId:'car7'}));assert.equal(data.size,0);
 assert.equal(store.getSnapshot().draft.vehicleId,'car7');store.clearPrivateDraft('owner-1');
 assert.ok(store.getSnapshot().draft);store.clearPrivateDraft('owner-2');assert.equal(store.getSnapshot().draft,null);
 store.setPrivateDraft(draft,'owner-2');store.clearPrivateDraft(null);assert.equal(store.getSnapshot().draft,null);
 assert.equal(createBookingStore(()=>storage,()=>1000).getSnapshot().draft,null);
});
test('history uses authenticated no-store GET only, URL encodes cursor and never creates a ride',async()=>{
 const calls=[],api=createApiClient({baseUrl:'https://api.example.invalid',getAccessToken:()=> 'fixture',fetch:async(url,opts)=>{
  calls.push([url,opts]);assert.equal(opts.method,'GET');assert.equal(opts.cache,'no-store');assert.equal(new Headers(opts.headers).get('authorization'),'Bearer fixture');
  return new Response(JSON.stringify(new URL(url).pathname.endsWith('/'+id)?detail:{items:[item],nextCursor:null}));
 }});
 const client=createHistoryClient(api.request),cursor='123:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
 await client.page(null);await client.page(cursor);await client.detail(id);
 assert.equal(calls.length,3);assert.equal(new URL(calls[1][0]).searchParams.get('cursor'),cursor);assert.equal(new URL(calls[1][0]).searchParams.get('limit'),'20');
 assert.throws(()=>client.detail('../../other'));assert.equal(calls.length,3);
});
