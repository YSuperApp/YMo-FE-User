const assert=require('node:assert/strict'),{test}=require('node:test');
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const id='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const item={id,tripId:id,kind:'reminder-30',title:'Reminder',body:'Body',createdAt:'2026-12-29T01:00:00Z',readAt:null};
const unread={items:[item],unreadCount:54},read={items:[{...item,readAt:'2026-12-29T02:00:00Z'}],unreadCount:0};
function harness(send){
 const hooks=[],effects=[],calls=[];let cursor=0;
 const request=async(path,input)=>{calls.push([path,input.method??'GET']);return input.decode(await send(path,input));};
 const react={useState(initial){const index=cursor++;if(!(index in hooks))hooks[index]=typeof initial==='function'?initial():initial;return[hooks[index],value=>{hooks[index]=typeof value==='function'?value(hooks[index]):value;}];},useRef(initial){const index=cursor++;return hooks[index]??=( {current:initial});},useCallback:fn=>fn,useEffect:fn=>{effects.push(fn);}};
 const modules={react,'react/jsx-runtime':{jsx:(type,props)=>({type,props})},'react-native':{AppState:{currentState:'active',addEventListener:()=>({remove(){}})},StyleSheet:{create:v=>v}},
  'expo-router':{router:{push(){}}},'../session/session-provider':{useSession:()=>({state:{status:'active',identity:{issuer:'fixture',subject:'dev:test'}},request,registerLogoutCleanup:()=>()=>{}})},
  '@/components/themed-text':{ThemedText:'Text'},'./notification-model':require('../src/features/notifications/notification-model.ts'),
  './customer-push':{listenCustomerPush:async()=>()=>{}},'./customer-notifications-context':{CustomerNotificationsContext:{Provider:'Provider'}},
 };
 const exports={},source=ts.transpileModule(fs.readFileSync('src/features/notifications/customer-notifications.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 vm.runInNewContext(source,{exports,AbortController,setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},require:id=>{assert.ok(id in modules,id);return modules[id];}});
 function render(){cursor=0;return exports.CustomerNotificationsProvider({children:null}).props.value;}
 render();effects[0]();return{calls,render};
}
test('Read All sends one bulk request, locks concurrent submits and refreshes authoritative unread counts',async()=>{
 let release,done=false;const post=new Promise(resolve=>{release=resolve;});
 const h=harness(async(path,input)=>{if(input.method==='POST'){await post;done=true;return;}return done?read:unread;});
 await h.render().refresh();assert.equal(h.render().page.unreadCount,54);
 const pending=h.render().readAll();await h.render().readAll();assert.equal(h.render().markingAll,true);
 assert.equal(h.calls.filter(c=>c[0].endsWith('/read-all')).length,1);release();await pending;
 assert.equal(h.render().page.unreadCount,0);assert.equal(h.render().markingAll,false);assert.equal(h.render().page.items[0].readAt,read.items[0].readAt);
});
test('failed Read All keeps unread state and reports an error without pretending success',async()=>{
 const h=harness(async(_path,input)=>{if(input.method==='POST')throw Error('offline');return unread;});
 await h.render().refresh();await h.render().readAll();
 assert.equal(h.render().page.unreadCount,54);assert.equal(h.render().page.items[0].readAt,null);assert.ok(h.render().error.includes('Chưa đánh dấu'));assert.equal(h.render().markingAll,false);
});
test('an older inbox response cannot restore unread state after Read All completes',async()=>{
 let release,gets=0;const stale=new Promise(resolve=>{release=resolve;});
 const h=harness(async(_path,input)=>{if(input.method==='POST')return;return ++gets===1?stale:read;});
 const pending=h.render().refresh();await h.render().readAll();release(unread);await pending;
 assert.equal(h.render().page.unreadCount,0);assert.equal(h.render().page.items[0].readAt,read.items[0].readAt);
});
