const assert=require('node:assert/strict');
const {test}=require('node:test');
const {decodeSchedulePage,createScheduleClient}=require('../src/features/schedule/schedule-model.ts');
const item={id:'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',tripCode:'YMO-1',status:'scheduled',serviceId:'motorbike',pickupLabel:'Vị trí hiện tại',destinationLabel:'FPT University HCMC',amount:126915,currency:'VND',distanceMeters:23400,scheduledPickupAt:'2026-12-30T03:00:00Z',createdAt:'2026-12-29T01:00:00Z'};
const page={items:[item],nextCursor:null,upcomingCount:1,cancelledCount:2};

test('schedule pages require scheduled timestamps and validate the selected status filter',()=>{
 assert.deepEqual(decodeSchedulePage(page,'upcoming'),page);
 const cancelled={...page,items:[{...item,status:'cancelled'}]};
 assert.equal(decodeSchedulePage(cancelled,'cancelled').items[0].status,'cancelled');
 for(const change of [{scheduledPickupAt:null},{scheduledPickupAt:'invalid'},{scheduledPickupAt:item.createdAt},{status:'completed'},{id:'invalid'},{amount:-1},{distanceMeters:0}])
  assert.throws(()=>decodeSchedulePage({...page,items:[{...item,...change}]},'upcoming'));
 assert.throws(()=>decodeSchedulePage(cancelled,'upcoming'));
 assert.throws(()=>decodeSchedulePage({...page,items:[item,item]},'upcoming'));
 assert.throws(()=>decodeSchedulePage({...page,cancelledCount:-1},'upcoming'));
});

test('schedule client sends the tab and pagination cursor to the owner-scoped endpoint',async()=>{
 let url;
 const client=createScheduleClient(async(path,input)=>{url=path;return input.decode(page);});
 await client.page('upcoming',null);
 assert.equal(url,'/api/customer/trips/schedules?status=upcoming&limit=20');
 await client.page('upcoming','123:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
 assert.ok(url.includes('cursor=123%3Aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'));
 assert.throws(()=>client.page('all',null));
});

test('schedule cards show the selected pickup time, stops, fare and status and open their detail',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
 const jsx=(type,props)=>({type,props}),exports={};
 const modules={
  'react/jsx-runtime':{jsx,jsxs:jsx},'react-native':{Pressable:'Button',View:'View',StyleSheet:{create:value=>value}},
  '@/components/brand/app-icon':{AppIcon:'Icon'},'@/components/themed-text':{ThemedText:'Text'},
  '../booking/booking-model':require('../src/features/booking/booking-model.ts'),
  '../booking/booking-schedule-model':require('../src/features/booking/booking-schedule-model.ts'),
  '../history/history-colors':require('../src/features/history/history-colors.ts'),
  './schedule-model':require('../src/features/schedule/schedule-model.ts'),
 };
 const source=ts.transpileModule(fs.readFileSync('src/features/schedule/schedule-card.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 vm.runInNewContext(source,{exports,require:id=>modules[id]});
 const text=value=>value==null||typeof value==='boolean'?'':Array.isArray(value)?value.map(text).join(''):typeof value==='object'?text(value.props?.children):String(value);
 let opened=0;const card=exports.ScheduleCard({item,onOpen(){opened++;}});
 for(const label of [item.pickupLabel,item.destinationLabel,'YMo Bike','23,4 km','126.915 đ','Đã đặt lịch','Đón lúc'])assert.ok(text(card).includes(label),label);
 assert.ok(text(card).includes(modules['../booking/booking-schedule-model'].formatPickupTime(item.scheduledPickupAt)));
 card.props.onPress();assert.equal(opened,1);
 const cancelled=exports.ScheduleCard({item:{...item,status:'cancelled'},onOpen(){}});
 assert.ok(text(cancelled).includes('Đã hủy'));assert.ok(!text(cancelled).includes('Đã đặt lịch'));
});
