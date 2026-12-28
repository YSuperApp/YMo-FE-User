const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');
const ts = require('typescript');

const jsx = (type, props) => ({type, props});
function load(relative) {
  const filename = path.resolve('src', relative);
  const exports = {};
  const modules = {
    react: {useState: value => [value, () => {}]},
    'react/jsx-runtime': {jsx, jsxs: jsx, Fragment: 'Fragment'},
    'react-native': {StyleSheet: {create: value => value}, View: 'View', Pressable: 'Pressable'},
    'expo-image': {Image: 'Image'},
    '@/hooks/use-theme': {useTheme: () => ({primary:'#0055eb',text:'#142441'})},
    '@/components/themed-text': {ThemedText:'Text'},
    '@/components/brand/app-icon': {AppIcon:'Icon'},
    '@/components/brand/radio-option': {RadioOption:'Radio'},
  };
  const code = ts.transpileModule(fs.readFileSync(filename,'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(code,{exports,require(name) {
    if (name in modules) return modules[name];
    if (/\.(png|webp)$/.test(name)) return name;
    if (name.startsWith('@/')) return require(path.resolve('src', name.slice(2)) + '.ts');
    return require(path.resolve(path.dirname(filename), name) + '.ts');
  }});
  return exports;
}
function nodes(value) {
  if (!value || typeof value !== 'object') return [];
  if (Array.isArray(value)) return value.flatMap(nodes);
  return [value,...nodes(value.props?.children)];
}
function text(value) {
  if (value == null || typeof value === 'boolean') return '';
  if (Array.isArray(value)) return value.map(text).join('');
  if (typeof value === 'object') return text(value.props?.children);
  return String(value);
}
const ready = {kind:'ready',route:{travelMode:'DRIVE',distanceMeters:8200,durationSeconds:1200}};

test('route strip shows only live distance and ETA', () => {
  const {BookingRouteStats} = load('features/booking/booking-route-stats.tsx');
  const tree = BookingRouteStats({state:ready,retry(){}});
  assert.ok(text(tree).includes('8,2 km')); assert.ok(text(tree).includes('20 phút'));
  assert.equal(tree.props.children.length,2);
  assert.ok(!text(tree).includes('Giao thông trực tiếp'));
  const unavailable = BookingRouteStats({state:{kind:'unavailable'},retry(){}});
  assert.ok(!text(unavailable).includes('8,2 km'));
  assert.ok(nodes(unavailable).some(node => node.props?.accessibilityRole === 'button'));
});

test('address card below the map keeps real addresses and disables editing while blocked', () => {
  const {JourneyCard} = load('features/booking/journey-card.tsx');
  const journey = {pickup:'Bến Thành',destination:'Nhà thờ Đức Bà'};
  let edits = 0;
  const props = {journey,compact:false,onEdit(){edits++;}};
  const tree = JourneyCard(props);
  assert.ok(text(tree).includes(journey.pickup)); assert.ok(text(tree).includes(journey.destination));
  tree.props.onPress();
  assert.equal(edits,1);
  assert.equal(JourneyCard({...props,disabled:true}).props.disabled,true);
});

test('vehicle rows retain selected semantics without check icons and show only their own mode metrics', () => {
  const {VehicleSelector} = load('features/booking/vehicle-selector.tsx');
  const fares = {motorbike:{status:'unavailable'},car4:{status:'available',quote:{amount:96000}},car7:{status:'available',quote:{amount:128000}}};
  const tree = VehicleSelector({selected:'car4',onSelect(){},compact:false,fares,routes:{DRIVE:ready}});
  const rows = nodes(tree).filter(node=>node.type==='Radio');
  assert.equal(rows[1].props.checked,true);
  assert.ok(!text(rows[0]).includes('8,2 km'));
  assert.ok(text(rows[1]).includes('8,2 km')); assert.ok(text(rows[2]).includes('8,2 km'));
  assert.ok(text(rows[1]).includes('96.000 đ'));
  assert.equal(nodes(tree).filter(node=>node.type==='Icon'&&node.props.name==='check').length,0);
});
