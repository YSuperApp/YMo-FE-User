const assert=require('node:assert/strict'),{test}=require('node:test');
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function harness(active=true){
 const calls=[],state=[];let cursor=0;
 const notice={id:'notice-1',tripId:'trip-1',kind:'reminder-30',title:'Còn 30 phút',body:'Chuẩn bị chuyến đi',createdAt:'2026-12-29T01:00:00Z',readAt:null};
 const inbox={page:{items:active?[notice]:[],unreadCount:active?1:0},error:'',markingAll:false,readAll:async()=>{calls.push('read-all');},refresh:async()=>{calls.push('refresh');},read:async id=>{calls.push(['read',id]);}};
 const jsx=(type,props)=>({type,props});
 const modules={react:{useState(value){const index=cursor++;if(!(index in state))state[index]=value;return[state[index],next=>{state[index]=next;}];},useCallback:fn=>fn,useEffect(){}},'react/jsx-runtime':{jsx,jsxs:jsx},
  'react-native':{View:'View',Pressable:'Button',ScrollView:'Scroll',ActivityIndicator:'Spinner',StyleSheet:{create:v=>v}},
  'react-native-safe-area-context':{SafeAreaView:'SafeArea'},
  'expo-router':{useIsFocused:()=>true,router:{push:path=>calls.push(['push',path])},Link:'Link'},
  '@/components/brand/app-icon':{AppIcon:'Icon'},'@/components/themed-text':{ThemedText:'Text'},
  '@/components/brand/feedback-state':{FeedbackState:'Feedback'},
  '@/hooks/use-layout-mode':{useLayoutMode:()=>({compact:true,wide:false})},
  '../session/session-provider':{useSession:()=>({state:{status:active?'active':'guest'}})},
  './customer-notifications-context':{useCustomerNotifications:()=>inbox},'./customer-notifications':{ScheduleReminderOptIn:'Reminder'},
  './notification-sections':require('../src/features/notifications/notification-sections.ts'),
  '@/navigation/routes':require('../src/navigation/routes.ts'),
 };
 function load(file,extra={}){const exports={};const source=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(source,{exports,setTimeout,clearTimeout,require:id=>{assert.ok(id in {...modules,...extra},id);return {...modules,...extra}[id];}});return exports;}
 const flatten=value=>value==null||typeof value==='boolean'?[]:Array.isArray(value)?value.flatMap(flatten):typeof value==='object'?[value,...flatten(typeof value.type==='function'?value.type(value.props):value.props?.children)]:[value];
 return {calls,inbox,load,flatten,render(Component){cursor=0;return flatten(Component());}};
}
const file='src/features/notifications/notifications-screen.tsx';
test('notifications page keeps guest login without the removed title and back header',()=>{
 const h=harness(false),{NotificationsScreen}=h.load(file),nodes=h.render(NotificationsScreen);
 const guest=nodes.find(n=>n?.type==='Feedback');assert.equal(guest.props.actionLabel,'Đăng nhập');guest.props.onAction();
 assert.deepEqual(h.calls.pop(),['push','/account']);
 assert.ok(!nodes.some(n=>n?.props?.accessibilityLabel==='Quay lại'));
 assert.ok(!nodes.some(n=>n?.type==='Reminder'));
});
test('notifications page opens an item through existing read and schedule actions without a refresh button',()=>{
 const h=harness(),{NotificationsScreen}=h.load(file),nodes=h.render(NotificationsScreen);
 assert.ok(!nodes.some(n=>n?.type==='Reminder'));assert.ok(nodes.includes('Còn 30 phút'));
 nodes.find(n=>n?.props?.accessibilityLabel==='Còn 30 phút').props.onPress();
 assert.deepEqual(h.calls,[['read','notice-1'],['push','/schedule']]);
 assert.ok(!nodes.some(n=>n?.props?.accessibilityLabel==='Tải lại thông báo'));
 assert.ok(!nodes.some(n=>n?.props?.accessibilityLabel==='Quay lại'));
});
test('notification fetch errors do not claim that the inbox is empty',()=>{
 const h=harness();h.inbox.page.items=[];h.inbox.error='Không tải được';
 const {NotificationsScreen}=h.load(file),nodes=h.render(NotificationsScreen);
 assert.ok(nodes.includes('Không tải được'));assert.ok(!nodes.some(n=>n?.props?.title==='Chưa có thông báo'));
});

test('All and Unread tabs filter rows and allow returning from the unread empty state',()=>{
 const h=harness();const read={...h.inbox.page.items[0],id:'read-2',title:'Thông báo đã đọc',readAt:'2026-12-29T01:01:00Z'};h.inbox.page.items.push(read);
 const {NotificationsScreen}=h.load(file);let nodes=h.render(NotificationsScreen);
 assert.ok(nodes.includes(read.title));
 nodes.find(n=>n?.props?.accessibilityLabel==='Chưa đọc'&&n.props.accessibilityRole==='tab').props.onPress();nodes=h.render(NotificationsScreen);
 assert.ok(!nodes.includes(read.title));assert.ok(nodes.includes('Còn 30 phút'));
 assert.equal(nodes.find(n=>n?.props?.accessibilityLabel==='Chưa đọc'&&n.props.accessibilityRole==='tab').props['aria-selected'],true);
 h.inbox.page.items=[read];nodes=h.render(NotificationsScreen);
 const empty=nodes.find(n=>n?.props?.title==='Bạn đã xem hết thông báo');assert.ok(empty);empty.props.onAction();
 nodes=h.render(NotificationsScreen);assert.ok(nodes.includes(read.title));
 nodes.find(n=>n?.props?.accessibilityLabel===read.title).props.onPress();assert.deepEqual(h.calls,[['push','/schedule']]);
});

test('header bell opens the notifications route and retains the unread badge',()=>{
 const h=harness(),{HeaderActions}=h.load('src/components/brand/app-header.tsx',{
  '@/constants/theme':{MaxContentWidth:1360},'@/hooks/use-theme':{useTheme:()=>({background:'#FFFFFF'})},
  '@/features/session/session-provider':{useSession:()=>({state:{status:'active'}})},
  '@/features/notifications/customer-notifications-context':{useCustomerNotifications:()=>h.inbox},
  './brand-mark':{BrandMark:'Brand'},'./app-icon':{AppIcon:'Icon'},
 });
 const nodes=h.flatten(HeaderActions());assert.ok(nodes.includes(1));
 nodes.find(n=>n?.props?.accessibilityLabel==='Thông báo').props.onPress();assert.deepEqual(h.calls,[['push','/notifications']]);
});

test('Read All uses the bulk action and is disabled for an empty inbox or pending save',()=>{
 const h=harness(),{NotificationsScreen}=h.load(file);let nodes=h.render(NotificationsScreen);
 const button=()=>nodes.find(n=>n?.props?.accessibilityLabel==='Đọc tất cả');
 assert.equal(button().props.disabled,false);button().props.onPress();assert.deepEqual(h.calls,['read-all']);
 h.inbox.markingAll=true;nodes=h.render(NotificationsScreen);assert.equal(button().props.disabled,true);
 h.inbox.markingAll=false;h.inbox.page.unreadCount=0;nodes=h.render(NotificationsScreen);assert.equal(button().props.disabled,true);
 assert.ok(!nodes.some(n=>n?.type==='Reminder'));
});
