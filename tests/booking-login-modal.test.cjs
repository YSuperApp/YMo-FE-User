const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');
const ts = require('typescript');
const jsx = (type,props) => ({type,props});
function nodes(value) {
  if (!value || typeof value !== 'object') return [];
  if (Array.isArray(value)) return value.flatMap(nodes);
  return [value,...nodes(value.props?.children)];
}
function text(value) {
  if (value == null || typeof value === 'boolean') return '';
  if (Array.isArray(value)) return value.map(text).join('');
  return typeof value === 'object' ? text(value.props?.children) : String(value);
}
function harness(relative,width=1024) {
  const states=[];let cursor=0;
  const filename=path.resolve('src/features/booking',relative), exports={};
  const modules={
    react:{useState(initial){const key=cursor++;if(!(key in states))states[key]=typeof initial==='function'?initial():initial;return [states[key],value=>{states[key]=value;}];},useEffect(){}},
    'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'Fragment'},
    'react-native':{Modal:'Modal',View:'View',ScrollView:'ScrollView',Pressable:'Pressable',Platform:{OS:'web'},
      StyleSheet:{create:value=>value},useWindowDimensions:()=>({width,height:800})},
    'expo-image':{Image:'Image'},'react-native-safe-area-context':{SafeAreaView:'SafeAreaView'},
    '@/components/brand/app-icon':{AppIcon:'Icon'},'@/components/themed-text':{ThemedText:'Text'},
    '@/components/brand/detail-modal':{DetailModal:'DetailModal'},'./vehicle-selector':{VehicleSelector:'VehicleSelector'},
    './booking-login-modal':{BookingLoginModal:'BookingLoginModal'},
    './booking-confirm-modal':{BookingConfirmModal:'BookingConfirmModal'},
    './booking-schedule-modal':{BookingScheduleModal:'BookingScheduleModal'},
    '@/hooks/use-theme':{useTheme:()=>({surface:'#FFF',primary:'#0055EB',onPrimary:'#FFF'})},
  };
  const code=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(code,{exports,require(name){
    if(name in modules)return modules[name];
    if(name.endsWith('.png'))return name;
    return require((name.startsWith('@/')?path.resolve('src',name.slice(2)):path.resolve(path.dirname(filename),name))+'.ts');
  }});
  return Object.fromEntries(Object.entries(exports).map(([name,fn])=>[name,(...args)=>{cursor=0;return fn(...args);} ]));
}
test('login prompt has one login action, decorative illustration and dismiss callbacks at desktop/mobile widths',()=>{
  for(const width of [1024,390,320]) {
    const {BookingLoginModal}=harness('booking-login-modal.tsx',width);
    let closes=0,logins=0;
    const tree=BookingLoginModal({visible:true,onClose(){closes++;},onLogin(){logins++;}});
    assert.equal(tree.props.visible,true);
    assert.ok(text(tree).includes('Đăng nhập để đặt xe'));
    assert.ok(!text(tree).includes('Tạo tài khoản'));
    const controls=nodes(tree).filter(node=>node.type==='Pressable');
    assert.equal(controls.length,2);
    controls.find(node=>node.props.accessibilityLabel==='Đóng').props.onPress();
    assert.equal(closes,1);
    tree.props.onRequestClose();assert.equal(closes,2);
    controls.find(node=>text(node).includes('Đăng nhập ngay')).props.onPress();assert.equal(logins,1);
    assert.equal(nodes(tree).find(node=>node.type==='Image').props.accessible,false);
  }
});
test('guest booking opens only the dedicated login prompt, dismisses it, and delegates existing login navigation',()=>{
  const {BookingOptions}=harness('booking-options.tsx');
  const calls=[];
  const props={selected:'motorbike',journey:{pickup:'Điểm đón A',destination:'Điểm đến B'},onSelect(){},compact:false,guidance:{kind:'idle'},
    fares:{motorbike:{status:'available',quote:{amount:32000,expiresAt:new Date(Date.now()+1800000).toISOString()}},car4:{status:'unavailable'},car7:{status:'unavailable'}},
    retryFares(){},authenticated:false,busy:false,blocked:false,uncertain:false,error:'',onConfirm:()=>calls.push('confirm'),onLogin:()=>calls.push('login')};
  const render=()=>nodes(BookingOptions(props));
  render().find(node=>node.props?.nativeID==='ymo-booking-submit').props.onPress();
  let tree=render();
  assert.equal(tree.find(node=>node.type==='BookingLoginModal').props.visible,true);
  assert.equal(tree.find(node=>node.type==='DetailModal').props.visible,false);
  tree.find(node=>node.type==='BookingLoginModal').props.onClose();
  assert.equal(render().find(node=>node.type==='BookingLoginModal').props.visible,false);assert.deepEqual(calls,[]);
  render().find(node=>node.props?.nativeID==='ymo-booking-submit').props.onPress();
  render().find(node=>node.type==='BookingLoginModal').props.onLogin();
  assert.deepEqual(calls,['login']);assert.equal(render().find(node=>node.type==='BookingLoginModal').props.visible,false);
  props.authenticated=true;
  render().find(node=>node.props?.nativeID==='ymo-booking-submit').props.onPress();
  tree=render();assert.equal(tree.find(node=>node.type==='BookingLoginModal').props.visible,false);
  assert.equal(tree.find(node=>node.type==='DetailModal').props.visible,false);
  const confirmation=tree.find(node=>node.type==='BookingConfirmModal');
  assert.equal(confirmation.props.visible,true);assert.equal(confirmation.props.journey,props.journey);
  assert.deepEqual(calls,['login']);confirmation.props.onConfirm();assert.deepEqual(calls,['login','confirm']);
});

test('confirmation modal shows actual journey, selected vehicle, route and fare with separate dismiss and confirm actions',()=>{
  const {BookingConfirmModal}=harness('booking-confirm-modal.tsx');
  let closes=0,confirmed=0;
  const props={visible:true,journey:{pickup:'Bến Thành',destination:'Nhà thờ Đức Bà'},selected:'motorbike',
    guidance:{kind:'ready',route:{travelMode:'TWO_WHEELER',distanceMeters:8200,durationSeconds:1200}},
    quote:{amount:47639,expiresAt:new Date(Date.now()+1800000).toISOString()},disabled:false,
    onClose(){closes++;},onConfirm(){confirmed++;},onPayment(){}};
  const tree=BookingConfirmModal(props);
  for(const value of ['Bến Thành','Nhà thờ Đức Bà','Xe máy','8,2 km','20 phút','47.639 đ','Tiền mặt'])assert.ok(text(tree).includes(value),value);
  assert.equal(confirmed,0);
  nodes(tree).find(node=>node.type==='Pressable'&&text(node)==='Hủy').props.onPress();assert.equal(closes,1);assert.equal(confirmed,0);
  nodes(tree).find(node=>node.props?.nativeID==='ymo-booking-confirm-action').props.onPress();assert.equal(confirmed,1);
  for(const changed of [{disabled:true},{quote:null},{quote:{...props.quote,expiresAt:'2000-01-01T00:00:00Z'}}]){
    const button=nodes(BookingConfirmModal({...props,...changed})).find(node=>node.props?.nativeID==='ymo-booking-confirm-action');
    assert.equal(button.props.disabled,true);button.props.onPress();assert.equal(confirmed,1);
  }
});

test('selecting an expired vehicle refreshes fares, while valid quotes and blocked selections do not',()=>{
  const {BookingOptions}=harness('booking-options.tsx');
  const selections=[];let refreshes=0,bookings=0;
  const props={journey:{pickup:'Fixture A',destination:'Fixture B'},selected:'motorbike',onSelect:id=>selections.push(id),compact:false,guidance:{kind:'idle'},
    fares:{motorbike:{status:'expired'},car4:{status:'available',quote:{amount:96000}},car7:{status:'expired'}},
    retryFares(){refreshes++;},authenticated:false,busy:false,blocked:false,uncertain:false,error:'',onConfirm(){bookings++;},onLogin(){}};
  const selector=()=>nodes(BookingOptions(props)).find(node=>node.type==='VehicleSelector');
  assert.ok(text(BookingOptions({...props,selected:'car4'})).includes('30 phút'));
  selector().props.onSelect('motorbike');
  assert.deepEqual(selections,['motorbike']);assert.equal(refreshes,1);
  selector().props.onSelect('car4');assert.equal(refreshes,1);
  selector().props.onSelect('car7');assert.equal(refreshes,2);
  for(const block of ['busy','uncertain']){
    props[block]=true;selector().props.onSelect('motorbike');props[block]=false;
  }
  assert.equal(refreshes,2);assert.equal(selections.length,3);assert.equal(bookings,0);
});
