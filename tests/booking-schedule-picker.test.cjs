const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function component(file, name) {
  const state = []; let index = 0;
  const jsx = (type,props) => ({type,props});
  const modules = {
    react:{useRef:() => ({current:{measureInWindow:callback => callback(20,100,360,44)}}),useState(initial) {const key = index++; if (!(key in state)) state[key] = typeof initial === 'function' ? initial() : initial; return [state[key],next => {state[key] = next;}];}},
    'react/jsx-runtime':{jsx,jsxs:jsx},
    'react-native':{View:'View',Pressable:'Button',ScrollView:'Scroll',Modal:'Modal',TextInput:'Input',Platform:{OS:'web'},StyleSheet:{create:x => x},useWindowDimensions:() => ({width:390,height:844})},
    'react-native-safe-area-context':{SafeAreaView:'SafeAreaView'},
    'expo-image':{Image:'Image'},
    '@/components/brand/app-icon':{AppIcon:'Icon'},
    '@/components/themed-text':{ThemedText:'Text'},
    './booking-schedule-model':require('../src/features/booking/booking-schedule-model.ts'),
    './booking-schedule-dropdown':{ScheduleDateDropdown:'Calendar',ScheduleTimeDropdown:'Time'},
  };
  const exports = {};
  const source = ts.transpileModule(fs.readFileSync(`src/features/booking/${file}.tsx`,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(source,{exports,require(id) {if (id.endsWith('.png')) return id; if (!(id in modules)) throw new Error(id); return modules[id];}});
  const nodes = value => !value || typeof value !== 'object' ? [] : Array.isArray(value) ? value.flatMap(nodes) : [value,...nodes(value.props?.children)];
  return props => {index = 0; return nodes(exports[name](props));};
}

test('date and time buttons toggle one dropdown; selecting a day closes its calendar', () => {
  const render = component('booking-schedule-modal','BookingScheduleModal');
  const props = {value:new Date(2028,1,29,9,25).toISOString(),onClose(){},onSelect(){}};
  let tree = render(props);
  assert.equal(tree.some(node => node.type === 'Input'),false);
  assert.equal(tree.some(node => ['Hôm nay','Ngày mai'].includes(node.props?.accessibilityLabel)),false);
  tree.find(node => node.props?.accessibilityLabel?.startsWith('Ngày đón,')).props.onPress();
  tree = render(props);
  assert.ok(tree.find(node => node.type === 'Calendar'));
  const popup = tree.find(node => node.props?.nativeID === 'ymo-schedule-floating-picker');
  assert.equal(popup.props.style[0].position,'absolute');
  assert.equal(popup.props.style[1].width,248);
  assert.equal(popup.props.style[1].top,49);
  assert.equal(tree.some(node => node.type === 'Time'),false);
  tree.find(node => node.props?.accessibilityLabel?.startsWith('Giờ đón,')).props.onPress();
  tree = render(props);
  assert.ok(tree.find(node => node.type === 'Time'));
  assert.equal(tree.find(node => node.props?.nativeID === 'ymo-schedule-floating-picker').props.style[1].width,176);
  assert.equal(tree.some(node => node.type === 'Calendar'),false);
  tree.find(node => node.type === 'Time').props.onSelect('10:45');
  tree = render(props);
  assert.ok(tree.some(node => node.props?.accessibilityLabel === 'Giờ đón, 10:45'));
  tree.find(node => node.props?.accessibilityLabel?.startsWith('Ngày đón,')).props.onPress();
  tree = render(props);
  tree.find(node => node.type === 'Calendar').props.onSelect('01/03/2028');
  tree = render(props);
  assert.ok(tree.some(node => node.props?.accessibilityLabel === 'Ngày đón, 01/03/2028'));
  assert.equal(tree.some(node => node.type === 'Calendar'),false);
});

test('calendar navigates across year boundaries and disables past dates', () => {
  const render = component('booking-schedule-dropdown','ScheduleDateDropdown');
  const year = new Date().getFullYear() + 2;
  let selected;
  const props = {value:`31/12/${year}`,onSelect:value => {selected = value;}};
  let tree = render(props);
  tree.find(node => node.props?.accessibilityLabel === 'Tháng sau').props.onPress();
  tree = render(props);
  tree.find(node => node.props?.accessibilityLabel === `Ngày 01/01/${year + 1}`).props.onPress();
  assert.equal(selected,`01/01/${year + 1}`);
  const today = new Date();
  const renderCurrent = component('booking-schedule-dropdown','ScheduleDateDropdown');
  tree = renderCurrent({value:`01/${String(today.getMonth()+1).padStart(2,'0')}/${today.getFullYear()}`,onSelect(){}});
  assert.equal(tree.find(node => node.props?.accessibilityLabel === 'Tháng trước').props.disabled,true);
  if (today.getDate() > 1) assert.equal(tree.find(node => node.props?.accessibilityLabel?.startsWith('Ngày 01/')).props.disabled,true);
});

test('hour and minute choices preserve the other part of the selected time', () => {
  const render = component('booking-schedule-dropdown','ScheduleTimeDropdown');
  let selected;
  const props = {value:'09:25',onSelect:value => {selected=value;}};
  let tree = render(props);
  tree.find(node => node.props?.accessibilityLabel === 'Giờ 14').props.onPress();
  assert.equal(selected,'14:25');
  tree = render({...props,value:selected});
  tree.find(node => node.props?.accessibilityLabel === 'Phút 05').props.onPress();
  assert.equal(selected,'14:05');
});
