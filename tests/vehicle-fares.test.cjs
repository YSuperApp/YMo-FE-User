const assert = require('node:assert/strict');
const {test} = require('node:test');
const {vehicleFares,routeFailure,routeFailureMessage} = require('../src/features/routes/route-state.ts');
const {decodeQuotePreview} = require('../src/features/quotes/quote-model.ts');
const {preview} = require('./fixtures/quotes.cjs');
const ready = (mode, meters, outcome='success') => ({kind:'ready', ...decodeQuotePreview(preview(mode,meters,800,outcome),mode)});

test('all three real server-issued quote IDs and fares remain available together', () => {
  const bike=ready('TWO_WHEELER',6000), car=ready('DRIVE',4200);
  const fares=vehicleFares(bike,car);
  assert.equal(fares.motorbike.quote.amount,35500);
  assert.equal(fares.car4.quote.amount,58800);
  assert.equal(fares.car7.quote.amount,67200);
  assert.equal(fares.motorbike.quote.quoteId,bike.quotes[0].quoteId);
  assert.equal(fares.car4.quote.quoteId,car.quotes[0].quoteId);
  assert.equal(fares.car7.quote.quoteId,car.quotes[1].quoteId);
  assert.notEqual(fares.car4.quote.quoteId,fares.car7.quote.quoteId);
});
test('a slow or unavailable car request does not hide a valid motorcycle quote',()=>{
  const bike=ready('TWO_WHEELER',6000);
  for(const kind of ['loading','limited','unavailable','no-route']){
    const fares=vehicleFares(bike,{kind});
    assert.equal(fares.motorbike.status,'available');
    assert.equal(fares.car4.status,kind==='loading'?'loading':'unavailable');
    assert.equal(fares.car7.status,fares.car4.status);
  }
});
test('expiry of one car token and wrong-mode responses never enable the wrong fare',()=>{
  const car=ready('DRIVE',6000), bike=ready('TWO_WHEELER',6000);
  const partial={...car,quotes:car.quotes.filter(q=>q.serviceId==='car7')};
  assert.equal(vehicleFares(bike,partial).car4.status,'expired');
  assert.equal(vehicleFares(bike,partial).car7.status,'available');
  assert.equal(vehicleFares({...bike,quotes:[],fareStatus:'expired'},car).motorbike.status,'expired');
  const wrong=vehicleFares(car,bike);
  assert.deepEqual(Object.values(wrong).map(f=>f.status),['unavailable','unavailable','unavailable']);
});

test('route failure categories distinguish timeout, network, quota, invalid input and provider failure',()=>{
 const {ApiError}=require('../src/services/api/errors.ts');
 for(const [err,reason,word] of [
  [new ApiError('timeout'),'timeout','quá lâu'], [new ApiError('network'),'network','kết nối'],
  [new ApiError('http',503),'service','gián đoạn'],[new ApiError('http',400),'invalid-journey','Hành trình'],
  [new ApiError('invalid-response'),'invalid-response','không hợp lệ'],
  [new ApiError('http',401),'session','Phiên'],
 ]){
  const state=routeFailure(err);assert.equal(state.kind,'unavailable');assert.equal(state.reason,reason);
  assert.ok(routeFailureMessage(state).includes(word));
 }
 assert.equal(routeFailure(new ApiError('http',429)).kind,'limited');
 assert.equal(routeFailureMessage(routeFailure(Error('private internals'))).includes('private'),false);
});
