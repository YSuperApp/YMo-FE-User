const {test}=require('node:test'),assert=require('node:assert/strict');
const {decodeHistoryPage,decodeHistoryDetail,historyRebookDraft,appendHistory,groupHistoryByDay,historyTime}=require('../src/features/history/history-model.ts');
const {createHistoryClient}=require('../src/features/history/history-client.ts');
const {createApiClient}=require('../src/services/api/client.ts');
const {createBookingStore}=require('../src/features/booking/booking-draft-storage.ts');
const {routeRequest}=require('../src/features/routes/route-model.ts');
const {historyDayKey,historyDayLabel,buildCalendarDays,shiftCalendarMonth,isHistoryDate}=require('../src/features/history/history-calendar.ts');
const {historyDetailPresentation,detailTimestamp}=require('../src/features/history/history-detail-model.ts');
const id='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',id2='bbbbbbbb-bbbb-cccc-dddd-eeeeeeeeeeee';
const item={id,tripCode:'YMO-HISTORY',status:'completed',serviceId:'car4',pickupLabel:'Fixture old pickup',destinationLabel:'Fixture old destination',amount:84000,currency:'VND',paymentStatus:'paid',createdAt:'2026-12-26T01:00:00Z'};
const trip={...item,version:5,updatedAt:'2026-12-26T01:20:00Z',distanceMeters:6000,durationSeconds:800,paymentMethod:'cash',driver:null,tracking:null,receipt:{completedAt:'2026-12-26T01:20:00Z',paidAt:'2026-12-26T01:20:00Z',driver:null,canRate:false,rating:null}};
const stops={pickup:{latitude:10.77,longitude:106.7},destination:{latitude:10.81,longitude:106.72}};
const detail={trip,rebook:stops};

test('detail uses actual payment/receipt state and never invents rating, driver or cancellation time',()=>{
 const complete=historyDetailPresentation(trip);assert(complete.completed);assert(complete.canViewReceipt);assert.equal(complete.paymentLabel,'Đã thanh toán');assert.equal(complete.canRate,false);assert.equal(complete.rating,null);assert.equal(complete.driver,null);
 const cancelled=historyDetailPresentation({...trip,status:'cancelled',paymentStatus:'cancelled',receipt:null,cancellation:{actor:'customer',cancelledAt:'2026-12-26T01:05:00Z'}});
 assert(!cancelled.canViewReceipt);assert(!cancelled.canRate);assert.equal(cancelled.paymentLabel,'Đã hủy');assert.equal(cancelled.cancelledAt,'2026-12-26T01:05:00Z');
 assert.equal(historyDetailPresentation({...trip,status:'cancelled',paymentStatus:'paid',receipt:null}).paymentLabel,'Đã ghi nhận thu tiền');
 const missing=historyDetailPresentation({...trip,receipt:null,paymentStatus:'pending'});assert(!missing.canViewReceipt);assert(!missing.canRate);assert.equal(missing.completedAt,null);assert.equal(missing.paymentLabel,'Chưa xác nhận thu tiền');
 const rated=historyDetailPresentation({...trip,receipt:{...trip.receipt,canRate:false,rating:{stars:4,comment:null,createdAt:'2026-12-26T02:00:00Z'}}});assert.equal(rated.rating.stars,4);assert(!rated.canRate);
 assert.equal(detailTimestamp('2026-12-26T17:05:00Z'),'00:05 · 27/12/2026');
});

test('history calendar matches Monday-first driver calendar, leap years and Vietnam days',()=>{
 assert.equal(historyDayKey('2026-12-26T17:00:00Z'),'2026-12-27');
 assert.equal(historyDayLabel('2026-12-27','2026-12-27'),'Hôm nay, 27/12');
 assert.equal(historyDayLabel('2026-12-26','2026-12-27'),'Hôm qua, 26/12');
 assert.equal(historyDayLabel('2025-12-26','2026-12-27'),'26/12/2025');
 const days=buildCalendarDays('2024-02');assert.equal(days.length%7,0);assert.deepEqual(days.slice(0,4),[null,null,null,'2024-02-01']);assert(days.includes('2024-02-29'));
 assert.equal(shiftCalendarMonth('2026-12',1),'2027-01');assert.equal(shiftCalendarMonth('2026-01',-1),'2025-12');
 assert.equal(shiftCalendarMonth('9999-12',1),'9999-12');assert.equal(shiftCalendarMonth('0001-01',-1),'0001-01');
 assert(isHistoryDate('2024-02-29'));for(const date of ['2026-02-29','2026-2-1','2026-13-01','bad','0001-01-01','9999-12-31'])assert(!isHistoryDate(date));
});

test('history status/day filters are included on every cursor page and invalid filters never fetch',async()=>{
 const calls=[],request=async(url)=>{calls.push(url);return {items:[],nextCursor:null};};
 const client=createHistoryClient(request),filter={status:'cancelled',date:'2026-12-27'};
 await client.page(null,undefined,filter);await client.page('123:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',undefined,filter);
 for(const call of calls){const url=new URL(call,'https://fixture.invalid');assert.equal(url.searchParams.get('status'),'cancelled');assert.equal(url.searchParams.get('date'),'2026-12-27');}
 await assert.rejects(async()=>client.page(null,undefined,{status:'searching',date:null}));
 await assert.rejects(async()=>client.page(null,undefined,{status:'all',date:'2026-02-30'}));assert.equal(calls.length,2);
});

test('history rejects an unfiltered server response and validates additive list metadata',async()=>{
 const client=createHistoryClient(async(_url,options)=>options.decode({items:[item],nextCursor:null}));
 await assert.rejects(()=>client.page(null,undefined,{status:'cancelled',date:null}));
 await assert.rejects(()=>client.page(null,undefined,{status:'all',date:'2026-12-27'}));
 const row={...item,distanceMeters:6000,paymentMethod:'cash'};
 assert.deepEqual(decodeHistoryPage({items:[row],nextCursor:null}).items,[row]);
 for(const value of [{distanceMeters:-1},{distanceMeters:'6000'},{paymentMethod:'private-provider-data'}])assert.throws(()=>decodeHistoryPage({items:[{...item,...value}],nextCursor:null}));
});

test('trip sections use Vietnam calendar days across UTC midnight and retain all terminal states',()=>{
 const sameDay={...item,id:id2,status:'cancelled',createdAt:'2026-12-26T17:30:00Z'};
 const next={...item,createdAt:'2026-12-27T01:00:00Z'};
 const previous={...item,id:'cccccccc-bbbb-cccc-dddd-eeeeeeeeeeee',status:'unmatched',createdAt:'2026-12-26T16:59:00Z'};
 const items=[next,sameDay,previous],groups=groupHistoryByDay(items);
 assert.deepEqual(groups.map(g=>[g.date,g.items.map(t=>t.status)]),[['27/12/2026',['completed','cancelled']],['26/12/2026',['unmatched']]]);
 assert.deepEqual(items,[next,sameDay,previous]);assert.equal(historyTime(sameDay.createdAt),'00:30');
 assert.deepEqual(groupHistoryByDay([]),[]);
});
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
