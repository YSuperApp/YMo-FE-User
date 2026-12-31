const assert=require('node:assert/strict');
const {test}=require('node:test');
const {scheduleDetailPresentation}=require('../src/features/schedule/schedule-detail-model.ts');
const trip={status:'cancelled',paymentStatus:'cancelled',cancellation:{actor:'customer',cancelledAt:'2026-12-29T02:35:16Z'}};
test('cancelled schedule details use authoritative cancellation and payment data',()=>{
 const model=scheduleDetailPresentation(trip);
 assert.equal(model.title,'Đã hủy chuyến');assert.equal(model.actor,'Khách hàng');
 assert.equal(model.cancelledAt,trip.cancellation.cancelledAt);
 assert.equal(model.payment,'Đã hủy thanh toán');assert.equal(model.reason,'Chưa được cung cấp');
 assert.equal(model.cancelled,true);
});
test('missing cancellation data stays unavailable and paid trips never claim cancelled payment',()=>{
 const model=scheduleDetailPresentation({...trip,paymentStatus:'paid',cancellation:null});
 assert.equal(model.actor,'Chưa có thông tin');assert.equal(model.cancelledAt,null);
 assert.equal(model.payment,'Đã ghi nhận thu tiền');
});
test('all schedule lifecycle states have distinct status copy',()=>{
 for(const status of ['scheduled','pending-dispatch','searching','assigned','arrived','in-progress','completed','unmatched']){
  const model=scheduleDetailPresentation({...trip,status,paymentStatus:'pending',cancellation:null});
  assert.ok(model.title);assert.ok(model.description);assert.equal(model.cancelled,false);
 }
 assert.equal(scheduleDetailPresentation({...trip,status:'scheduled',paymentStatus:'pending'}).payment,'Thanh toán sau chuyến');
});

test('schedule detail renders cancellation evidence and preserves refresh, support and cancellation actions',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
 let dialog=null,refreshed=0,cancelled=0;
 const jsx=(type,props)=>({type,props}),exports={};
 const modules={
  react:{useState:()=>[dialog,value=>{dialog=value;}]},'react/jsx-runtime':{jsx,jsxs:jsx},
  'react-native':{Pressable:'Button',View:'View',ActivityIndicator:'Spinner',StyleSheet:{create:value=>value},useWindowDimensions:()=>({width:375})},
  '@/components/brand/app-icon':{AppIcon:'Icon'},
  '@/hooks/use-layout-mode':{useLayoutMode:()=>({wide:false,compact:true})},
  '@/components/brand/detail-modal':{DetailModal:'Modal'},'@/components/themed-text':{ThemedText:'Text'},
  '../booking/booking-model':require('../src/features/booking/booking-model.ts'),
  '../booking/booking-schedule-model':require('../src/features/booking/booking-schedule-model.ts'),
  '../notifications/customer-notifications':{ScheduleReminderOptIn:'Reminder'},'../support/trip-complaint':{TripComplaint:'Support'},
  '../trips/trip-state':require('../src/features/trips/trip-state.ts'),
  '../trips/trip-tracking-card':{TripTrackingCard:'Tracking'},'../trips/trip-receipt-card':{TripReceiptCard:'Receipt'},
  './schedule-detail-model':{scheduleDetailPresentation},
 };
 const source=ts.transpileModule(fs.readFileSync('src/features/schedule/schedule-trip-detail.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 vm.runInNewContext(source,{exports,require:id=>{assert.ok(id in modules,id);return modules[id];}});
 const flatten=value=>value==null||typeof value==='boolean'?[]:Array.isArray(value)?value.flatMap(flatten):typeof value==='object'?[value,...flatten(typeof value.type==='function'?value.type(value.props):value.props?.children)]:[value];
 const props={trip:{...trip,id:'test-trip',tripCode:'YMO-19',serviceId:'motorbike',pickupLabel:'Điểm đón mẫu',destinationLabel:'Điểm đến mẫu',amount:126915,distanceMeters:23400},busy:false,error:'',onRefresh(){refreshed++;},onCancel(){cancelled++;},onRetry(){}};
 let nodes=flatten(exports.ScheduleTripDetail(props));
 for(const label of ['Đã hủy chuyến','Khách hàng','Đã hủy thanh toán','Chưa được cung cấp','Điểm đón mẫu','Điểm đến mẫu'])assert.ok(nodes.includes(label),label);
 const button=label=>nodes.find(n=>n?.type==='Button'&&n.props.accessibilityLabel===label);
 button('Kiểm tra trạng thái').props.onPress();assert.equal(refreshed,1);
 assert.equal(button('Hủy lịch'),undefined);
 button('Hỗ trợ chuyến này').props.onPress();nodes=flatten(exports.ScheduleTripDetail(props));
 assert.ok(nodes.some(n=>n?.type==='Support'));
 const support=nodes.find(n=>n?.type==='Support');assert.equal(support.props.tripId,props.trip.id);assert.equal(support.props.mode,'support');assert.equal(support.props.page,true);assert.equal(support.props.fullscreenModal,true);
 dialog=null;const scheduled={...props,trip:{...props.trip,status:'scheduled',paymentStatus:'pending',scheduledPickupAt:'2026-12-31T03:00:00Z'}};
 nodes=flatten(exports.ScheduleTripDetail(scheduled));assert.ok(nodes.some(n=>n?.type==='Reminder'));
 button('Hủy lịch').props.onPress();nodes=flatten(exports.ScheduleTripDetail(scheduled));
 button('Xác nhận hủy').props.onPress();assert.equal(cancelled,1);
 nodes=flatten(exports.ScheduleTripDetail({...scheduled,busy:true}));
 assert.equal(button('Kiểm tra trạng thái').props.disabled,true);assert.equal(button('Hủy lịch').props.disabled,true);
});
