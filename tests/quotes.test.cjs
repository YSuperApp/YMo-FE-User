const assert=require('node:assert/strict');
const {test}=require('node:test');
const {decodeQuotePreview,liveQuotes}=require('../src/features/quotes/quote-model.ts');
const {createQuoteClient,QuotePreviewTimeoutMs}=require('../src/features/quotes/quote-client.ts');
const {createApiClient}=require('../src/services/api/client.ts');
const {preview}=require('./fixtures/quotes.cjs');
test('typed server quote for selected mode, distinct car prices, no route/no fare',()=>{
 const car=decodeQuotePreview(preview('DRIVE',6000),'DRIVE');
 assert.deepEqual(car.quotes.map(q=>[q.serviceId,q.amount]),[['car4',82000],['car7',94000]]);
 assert.notEqual(car.quotes[0].quoteId,car.quotes[1].quoteId);
 const bike=decodeQuotePreview(preview('TWO_WHEELER',6000),'TWO_WHEELER');
 assert.equal(bike.quotes[0].amount,35500);
 assert.equal(decodeQuotePreview(preview('TWO_WHEELER',500),'TWO_WHEELER').quotes[0].amount,12000);
 assert.equal(decodeQuotePreview(preview('DRIVE',6000,800,'no-route'),'DRIVE').route,null);
 assert.equal(decodeQuotePreview(preview('DRIVE',6000,800,'fare-unavailable'),'DRIVE').quotes.length,0);
});
test('tampered, malformed or wrong-mode quotes fail closed, never accept client fare',()=>{
 const car=preview('DRIVE');
 for(const change of [{amount:-1},{amount:1.5},{currency:'USD'},{serviceId:'motorbike'},{quoteId:''},{expiresAt:'bad'}]){
  assert.throws(()=>decodeQuotePreview({...car,quotes:[{...car.quotes[0],...change},car.quotes[1]]},'DRIVE'));
 }
 assert.throws(()=>decodeQuotePreview({...car,quotes:[car.quotes[0],car.quotes[0]]},'DRIVE'));
 assert.throws(()=>decodeQuotePreview({...car,minimumBillableDistanceMeters:-1},'DRIVE'));
 assert.equal(decodeQuotePreview({...car,minimumBillableDistanceMeters:2000},'DRIVE').minimumBillableDistanceMeters,2000);
 assert.throws(()=>decodeQuotePreview({...car,route:null},'DRIVE'));
 assert.throws(()=>decodeQuotePreview(car,'TWO_WHEELER'));
});
test('expiration filter prevents use of stale quote',()=>{
 const q=decodeQuotePreview(preview('DRIVE'),'DRIVE').quotes;
 assert.equal(liveQuotes(q,Date.parse(q[0].expiresAt)-1).length,2);
 assert.equal(liveQuotes(q,Date.parse(q[0].expiresAt)).length,0);
});
test('quote preview uses one POST with only journey/mode, no client amount distance or URL secrets',async()=>{
 const input={origin:{latitude:10.8,longitude:106.7},destination:{address:'Public B'},travelMode:'DRIVE'};
 let calls=0; const api=createApiClient({baseUrl:'https://api.example.invalid',fetch:async(url,options)=>{
   calls++;assert.equal(url,'https://api.example.invalid/api/customer/quotes/preview');assert.equal(options.method,'POST');
   assert.deepEqual(JSON.parse(options.body),input);
   return new Response(JSON.stringify(preview('DRIVE')),{status:200});
 }});
 const result=await createQuoteClient(api).preview(input);
 assert.equal(result.quotes[0].amount,82000);assert.equal(calls,1);
});

test('long quote preview deadline is scoped to the preview; ordinary requests keep their short deadline',async()=>{
 const input={origin:{latitude:10.8,longitude:106.7},destination:{address:'Public B'},travelMode:'DRIVE'};
 let calls=0; const api=createApiClient({baseUrl:'https://api.example.invalid',timeoutMs:15,fetch:async()=>{calls++;await new Promise(r=>setTimeout(r,45));return Response.json(preview('DRIVE'));}});
 assert.equal(QuotePreviewTimeoutMs,45000);
 assert.equal((await createQuoteClient(api).preview(input)).quotes.length,2);
 await assert.rejects(api.request('/other',{method:'POST',body:{},decode:v=>v}),{kind:'timeout'});
 assert.equal(calls,2);
});
