const assert = require('node:assert/strict');
const {test} = require('node:test');
const {vehicleFares} = require('../src/features/routes/route-state.ts');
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
