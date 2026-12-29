const assert=require('node:assert/strict');
const {test}=require('node:test');
const {decodeNotices,savePushDevice}=require('../src/features/notifications/notification-model.ts');
const id='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const notice={id,tripId:id,kind:'reminder-30',title:'Còn 30 phút đến giờ đặt xe',body:'Nhắc lịch',createdAt:'2026-12-29T01:00:00Z',readAt:null};

test('notification inbox validates event kinds, identifiers, dates and counts',()=>{
 assert.deepEqual(decodeNotices({items:[notice],unreadCount:1}),{items:[notice],unreadCount:1});
 for(const bad of [{id:'invalid'},{tripId:'invalid'},{kind:'private-data'},{createdAt:'invalid'},{readAt:12},{body:[]},{title:'x'.repeat(201)}])
  assert.throws(()=>decodeNotices({items:[{...notice,...bad}],unreadCount:1}));
 assert.throws(()=>decodeNotices({items:[],unreadCount:-1}));
});

test('device registration returns an owner-scoped revoker for explicit logout',async()=>{
 const calls=[];const body={kind:'expo',endpoint:'ExpoPushToken[fixture]'};
 const request=async(path,input)=>{calls.push([path,input.method,input.body]);return input.decode(input.method==='PUT'?{id}:undefined);};
 const revoke=await savePushDevice(request,body,new AbortController().signal);await revoke();
 assert.deepEqual(calls,[['/api/customer/notifications/devices','PUT',body],['/api/customer/notifications/devices/'+id,'DELETE',undefined]]);
});

test('web push opt-in never registers a device when permission is denied',async()=>{
 const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
 const exports={};let calls=0;
 const source=ts.transpileModule(fs.readFileSync('src/features/notifications/customer-push.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
 vm.runInNewContext(source,{exports,require:()=>require('../src/features/notifications/notification-model.ts'),
  window:{isSecureContext:true,Notification:{},PushManager:{}},navigator:{serviceWorker:{}},Notification:{permission:'denied',requestPermission:async()=>'denied'}});
 const result=await exports.enableCustomerPush(async()=>{calls++;},true,new AbortController().signal);
 assert.equal(result.status,'denied');assert.equal(calls,0);
});

test('service-worker notification clicks always open the local schedule route',async()=>{
 const fs=require('node:fs'),vm=require('node:vm');const handlers={};let opened;
 vm.runInNewContext(fs.readFileSync('public/customer-push-sw.js','utf8'),{URL,self:{
  addEventListener:(event,callback)=>{handlers[event]=callback;},location:{origin:'https://app.example'},
  clients:{matchAll:async()=>[],openWindow:async(url)=>{opened=url;}},registration:{showNotification:async()=>{}},
 }});
 let pending;handlers.notificationclick({notification:{close(){},data:{url:'https://untrusted.example'}},waitUntil:value=>{pending=value;}});
 await pending;assert.equal(opened,'/schedule');
});
