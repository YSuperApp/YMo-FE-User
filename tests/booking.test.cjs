const assert = require('node:assert/strict');
const { test } = require('node:test');
const { validateJourney, validateConfirmedJourney, formatFare } = require('../src/features/booking/booking-model.ts');
const { createBookingStore, readBookingDraft, writeBookingDraft } = require('../src/features/booking/booking-draft-storage.ts');

function tabStorage() {
  const data = new Map();
  return {data, getItem:key => data.get(key) ?? null, setItem:(key,value) => data.set(key,value), removeItem:key => data.delete(key)};
}
const realDraft = {pickup:'Đại học FPT HCM', destination:'Đại học Tôn Đức Thắng HCM', vehicleId:'car4', isExample:false,
  pickupPlace:{latitude:10.84,longitude:106.81,label:'Đại học FPT HCM',placeId:'fpt',address:'Public landmark',source:'search'}};

test('a new booking provider can restore the same tab journey and selected coordinates after refresh', () => {
  const tab = tabStorage();
  const first = createBookingStore(() => tab, () => 1000);
  first.restore(); first.setDraft(realDraft);
  const second = createBookingStore(() => tab, () => 2000);
  assert.deepEqual(second.getServerSnapshot(), {draft:null,hydrated:false});
  second.restore();
  const restored = second.getSnapshot().draft;
  assert.equal(restored.pickup, realDraft.pickup);
  assert.equal(restored.destination, realDraft.destination);
  assert.equal(restored.vehicleId, 'car4');
  assert.deepEqual(restored.pickupPlace, realDraft.pickupPlace);
  assert.equal(readBookingDraft(tabStorage(), 2000), null);
});

test('functional vehicle updates persist before navigation and restoration never overwrites a newer selection', () => {
  const tab = tabStorage(); const store = createBookingStore(() => tab, () => 1000);
  let updates = 0; const unsubscribe = store.subscribe(() => updates++);
  store.setDraft(realDraft); store.restore();
  store.setDraft(current => ({...current,vehicleId:'car7'}));
  assert.equal(readBookingDraft(tab, 1001).vehicleId, 'car7');
  assert.equal(store.getSnapshot().draft.vehicleId, 'car7');
  unsubscribe(); store.setDraft(null);
  assert.equal(updates, 3); assert.equal(tab.data.size, 0);
});

test('expired, cleared and example bookings cannot reappear as real journeys', () => {
  const tab = tabStorage();
  writeBookingDraft(tab, realDraft, 1000);
  assert.equal(readBookingDraft(tab, 1000 + 31 * 60 * 1000), null);
  assert.equal(tab.data.size, 0);
  writeBookingDraft(tab, realDraft, 1000); writeBookingDraft(tab, null, 2000);
  assert.equal(readBookingDraft(tab, 2001), null);
  writeBookingDraft(tab, {...realDraft,isExample:true}, 2000);
  assert.equal(tab.data.size, 0);
});

test('blocked or corrupt browser storage does not break booking', () => {
  const blocked = {getItem:() => {throw new Error('blocked');}, setItem:() => {throw new Error('blocked');}, removeItem:() => {throw new Error('blocked');}};
  assert.equal(readBookingDraft(blocked), null);
  assert.doesNotThrow(() => writeBookingDraft(blocked, realDraft));
  assert.equal(readBookingDraft(undefined), null);
  const tab = tabStorage(); writeBookingDraft(tab, realDraft, 1000);
  const key = [...tab.data.keys()][0];
  for (const bad of ['{', JSON.stringify({version:1,savedAt:1000,draft:{...realDraft,vehicleId:'invalid'}})]) {
    tab.data.set(key,bad); assert.equal(readBookingDraft(tab, 1001), null);
  }
});

test('journey validation identifies the field to focus', () => {
  assert.equal(validateJourney('   ', 'Ga Biên Hòa').field, 'pickup');
  assert.equal(validateJourney('Bến xe', '\n\t').field, 'destination');
});
test('journey validation rejects equivalent addresses regardless of spacing and case', () => {
  assert.equal(validateJourney('  Ga   Biên Hòa ', 'ga biên hòa').field, 'destination');
});
test('journey validation accepts distinct addresses and enforces the length boundary', () => {
  assert.equal(validateJourney('A'.repeat(200), 'Bến xe'), null);
  assert.ok(validateJourney('A'.repeat(201), 'Bến xe'));
  assert.equal(validateJourney('Trường Sĩ quan Lục quân 2', 'Ga Biên Hòa'), null);
});
test('reference fares use Vietnamese currency formatting', () => {
  assert.equal(formatFare(28000), '28.000 đ');
  assert.equal(formatFare(98000), '98.000 đ');
  assert.equal(formatFare(138000), '138.000 đ');
});

// Phase 03: labels are not reliable identifiers for map/GPS selections.
test('selected coordinates distinguish identical labels and reject identical points', () => {
  const first={latitude:10.8,longitude:106.7,label:'Vị trí hiện tại',placeId:null,address:null,source:'gps'};
  const second={...first,latitude:10.82};
  assert.equal(validateJourney(first.label,second.label,first,second),null);
  assert.equal(validateJourney(first.label,'Điểm khác',first,{...first,label:'Điểm khác'}).field,'destination');
  assert.equal(validateJourney(first.label,second.label,first,{...second,label:'Stale'}).field,'destination');
  const tab=tabStorage();
  writeBookingDraft(tab,{pickup:first.label,destination:second.label,pickupPlace:first,destinationPlace:second,vehicleId:'car4',isExample:false},1000);
  const restored=readBookingDraft(tab,1001);
  assert.deepEqual(restored.pickupPlace,first); assert.deepEqual(restored.destinationPlace,second);
});

test('booking submission requires both explicitly confirmed stops and rejects stale details', () => {
  const pickup='Đại học FPT',destination='Đại học Tôn Đức Thắng';
  const a={...realDraft.pickupPlace,label:pickup};
  const b={...a,label:destination,placeId:'tdt-hcm',latitude:10.73,longitude:106.7};
  assert.equal(validateConfirmedJourney(pickup,destination).field,'pickup');
  assert.equal(validateConfirmedJourney(pickup,destination,a).field,'destination');
  assert.equal(validateConfirmedJourney(pickup,destination,a,b),null);
  assert.equal(validateConfirmedJourney(pickup,'Changed',a,b).field,'destination');
});
