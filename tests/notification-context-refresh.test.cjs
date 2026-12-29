const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const ts=require('typescript');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');

function harness(){
 const cache=new Map();
 const modules={
  react:React,'react/jsx-runtime':require('react/jsx-runtime'),
  'react-native':{AppState:{currentState:'active'},Pressable:'button',View:'div',StyleSheet:{create:value=>value}},
  'expo-router':{router:{push(){}}},
  '../session/session-provider':{useSession:()=>({state:{status:'guest'},request:async()=>{},registerLogoutCleanup:()=>()=>{}})},
  '@/components/brand/detail-modal':{DetailModal:'section'},
  '@/components/themed-text':{ThemedText:'span'},
  './notification-model':{},'./customer-push':{},
 };
 function load(name,reload=false){
  if(!reload&&cache.has(name))return cache.get(name);
  const file=path.resolve('src/features/notifications',name+'.tsx');
  const filename=fs.existsSync(file)?file:file.slice(0,-1);
  const exports={};
  const source=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(source,{exports,AbortController,setTimeout,clearTimeout,setInterval,clearInterval,require(id){
   if(id in modules)return modules[id];
   if(id.startsWith('./'))return load(id.slice(2));
   throw Error('Unexpected module: '+id);
  }});
  cache.set(name,exports);return exports;
 }
 return {load,hook:module=>module.useCustomerNotifications??load('customer-notifications-context').useCustomerNotifications};
}

test('notification consumer stays connected to the mounted provider after its component module refreshes',()=>{
 const h=harness();const mounted=h.load('customer-notifications');
 const refreshed=h.load('customer-notifications',true);
 const useNotifications=h.hook(refreshed);
 function HeaderConsumer(){return React.createElement('span',null,useNotifications().page.unreadCount);}
 assert.equal(renderToStaticMarkup(React.createElement(mounted.CustomerNotificationsProvider,null,React.createElement(HeaderConsumer))),'<span>0</span>');
});

test('a missing notification provider still reports a wiring error',()=>{
 const h=harness();const useNotifications=h.hook(h.load('customer-notifications'));
 function Consumer(){useNotifications();return null;}
 assert.throws(()=>renderToStaticMarkup(React.createElement(Consumer)),/CustomerNotificationsProvider required/);
});
