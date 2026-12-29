const assert = require('node:assert/strict');
const {test} = require('node:test');
const {parsePickupTime, pickupTimeFields} = require('../src/features/booking/booking-schedule-model.ts');

test('pickup time preserves the selected local date and minute', () => {
  const now = new Date(2026, 11, 29, 10).getTime();
  const value = parsePickupTime('30/12/2026', '08:05', now);
  assert.equal(value, new Date(2026, 11, 30, 8, 5).toISOString());
  assert.deepEqual(pickupTimeFields(value), {date:'30/12/2026',time:'08:05'});
});

test('invalid dates, invalid times, current minute and past times cannot be selected', () => {
  const now = new Date(2026, 11, 29, 10).getTime();
  for (const [date,time] of [['31/02/2027','12:00'],['30/12/2026','24:00'],['30/12/2026','08:60'],['29/12/2026','10:00'],['28/12/2026','12:00'],['',''],['30/12/2026','abc']]) {
    assert.equal(parsePickupTime(date,time,now), null, `${date} ${time}`);
  }
});

test('leap days are checked against their year', () => {
  assert.ok(parsePickupTime('29/02/2028','12:00',0));
  assert.equal(parsePickupTime('29/02/2027','12:00',0),null);
});

test('scheduled booking keeps the CTA enabled and submits the selected time through confirmation', () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const ts = require('typescript');
  const states = [];
  let index = 0, submissions = 0,submittedPickup;
  const jsx = (type,props) => ({type,props});
  const modules = {
    react: {useState(initial) {const key = index++; if (!(key in states)) states[key] = initial; return [states[key],value => {states[key] = value;}];}},
    'react/jsx-runtime': {jsx,jsxs:jsx},
    'react-native': {View:'View',Pressable:'Button',StyleSheet:{create:value => value}},
    '@/hooks/use-theme': {useTheme:() => ({})},
    './booking-schedule-model': require('../src/features/booking/booking-schedule-model.ts'),
    './booking-model': {formatFare:value => `${value} đ`},
    '@/features/routes/route-state': {routeFailureMessage:() => ''},
  };
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync('src/features/booking/booking-options.tsx','utf8'),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX},
  }).outputText;
  vm.runInNewContext(code,{exports,require(name) {return modules[name] ?? new Proxy({}, {get:(_,key) => key});}});
  const props = {journey:{},selected:'car4',authenticated:true,fares:{car4:{status:'available',quote:{amount:10000,expiresAt:new Date(Date.now()+600000).toISOString()}}},guidance:{kind:'ready'},onConfirm(_quote,pickup){submissions++;submittedPickup=pickup;}};
  const nodes = tree => !tree || typeof tree !== 'object' ? [] : Array.isArray(tree) ? tree.flatMap(nodes) : [tree,...nodes(tree.props?.children)];
  const render = () => {index = 0; return nodes(exports.BookingOptions(props));};
  let tree = render();
  const find = id => tree.find(node => node.props?.nativeID === id);
  assert.equal(find('ymo-booking-submit').props.disabled,false);
  find('ymo-booking-schedule').props.onPress();
  tree = render();
  const picker = tree.find(node => node.type === 'BookingScheduleModal');
  assert.ok(picker);
  const pickupTime = new Date(Date.now() + 3600000).toISOString();
  picker.props.onSelect(pickupTime);
  tree = render();
  assert.ok(find('ymo-booking-schedule-card'));
  assert.ok(tree.some(node => node.props?.children === 'Lịch đặt xe'));
  assert.ok(tree.some(node => node.props?.children === 'Thời gian đón'));
  assert.ok(tree.some(node => node.props?.children === require('../src/features/booking/booking-schedule-model.ts').formatPickupTime(pickupTime)));
  assert.equal(find('ymo-booking-submit').props.disabled,false);
  find('ymo-booking-submit').props.onPress();
  tree=render();
  assert.equal(submissions,0);
  const confirmation=tree.find(node=>node.type==='BookingConfirmModal');
  assert.equal(confirmation.props.visible,true);
  assert.equal(confirmation.props.scheduledPickupAt,pickupTime);
  confirmation.props.onConfirm();assert.equal(submissions,1);assert.equal(submittedPickup,pickupTime);
  tree.find(node => node.props?.accessibilityLabel === 'Hủy lịch').props.onPress();
  tree = render();
  assert.equal(find('ymo-booking-schedule-card'),undefined);
  assert.equal(find('ymo-booking-submit').props.disabled,false);
});
