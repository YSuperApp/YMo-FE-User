const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
function load(file,dependencies={}){
 const filename=path.resolve(path.dirname(module.filename),'..',file),compiled=new Module(filename,module);
 compiled.paths=module.paths;
 compiled.require=name=>Object.hasOwn(dependencies,name)?dependencies[name]:require(name);
 compiled._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,filename);
 return compiled.exports;
}
const chrome=load('src/navigation/navigation-chrome.tsx');
const Box=({children})=>React.createElement('div',null,children);
function Probe(){const {detail}=chrome.useNavigationChrome();return React.createElement('span',null,'chrome-ready:'+detail);}
function Tabs({children}){return React.createElement(Box,null,children);}
Tabs.Screen=Box;
const routes={booking:{href:'/booking',name:'booking',label:'Booking'},pickup:{href:'/pickup',name:'pickup',label:'Pickup'},account:{href:'/account',name:'account',label:'Account'},notifications:{href:'/notifications',name:'notifications',label:'Notifications'}};
const dependencies={
 'expo-router':{Tabs,usePathname:()=>'/history'},
 'expo-router/ui':{Tabs,TabList:Box,TabTrigger:Box,TabSlot:Probe},
 'react-native':{View:Box,Pressable:Box,StyleSheet:{create:s=>s}},
 'react-native-safe-area-context':{SafeAreaView:Box,useSafeAreaInsets:()=>({top:0,bottom:0,left:0,right:0})},
 '@/hooks/use-theme':{useTheme:()=>({background:'#FFF',surface:'#FFF',border:'#DDD',text:'#111',primary:'#06F'})},
 '@/navigation/navigation-chrome':chrome,
 '@/navigation/routes':{AppRoutes:routes,PrimaryNavigation:[]},
 '@/constants/theme':{Fonts:{sans:'sans-serif'},MaxContentWidth:1360},
 './themed-text':{ThemedText:Box},
 './brand/app-header':{AppHeader:Probe,HeaderActions:Box},
 './brand/brand-mark':{BrandMark:Box},
 './brand/app-icon':{AppIcon:Box},
};
for(const file of ['src/components/app-tabs.web.tsx','src/components/app-tabs.tsx']){
 test(file+' owns the chrome provider, including when mounted by a layout without it',()=>{
  const AppTabs=load(file,dependencies).default;
  assert.match(renderToStaticMarkup(React.createElement(AppTabs)),/chrome-ready:false/);
 });
}
test('missing chrome provider is still reported instead of silently using disconnected state',()=>{
 assert.throws(()=>renderToStaticMarkup(React.createElement(Probe)),/NavigationChromeProvider is required/);
});
