const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const jsx=(type,props)=>({type,props});
function nodes(value){if(!value||typeof value!=='object')return[];if(Array.isArray(value))return value.flatMap(nodes);return[value,...nodes(value.props?.children)];}
function load(mode){
 const state=[],interactive=[],status=[];let cursor=0,reloads=0;
 const modules={react:{useState(v){const i=cursor++;if(!(i in state))state[i]=typeof v==='function'?v():v;return[state[i],v=>state[i]=v];},useEffect(){},useCallback:fn=>fn},'react/jsx-runtime':{jsx,jsxs:jsx},'@/features/maps/map-canvas-sdk.web':{GoogleSdkCanvas:'SDK'},'@/components/brand/app-icon':{AppIcon:'Icon'}};
 const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/features/pickup/pickup-map.web.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:n=>modules[n],process:{env:{EXPO_PUBLIC_GOOGLE_MAPS_WEB_MODE:mode,EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY:"fixture"}},window:{location:{reload:()=>reloads++}}});
 return{interactive,status,get reloads(){return reloads;},render(){cursor=0;return nodes(exports.PickupMap({point:{latitude:10.77,longitude:106.69},onSelect(){},onStatus:s=>status.push(s),onInteractiveChange:v=>interactive.push(v)}));}};
}
test('pickup always renders the centered SDK and never falls back to an iframe regardless of old mode settings',()=>{
 for(const mode of ['sdk','embed',undefined]){const h=load(mode),tree=h.render(),sdk=tree.find(n=>n.type==='SDK');assert(sdk);assert.equal(sdk.props.centerPinSelection,true);assert.equal(tree.some(n=>n.type==='iframe'),false);
 sdk.props.onStatus('ready');assert.equal(h.interactive.at(-1),true);assert.equal(h.status.at(-1),'ready');}
});
test('SDK denial displays an explicit error and reload action without returning to embed',()=>{
 const h=load('sdk');h.render().find(n=>n.type==='SDK').props.onStatus('error');const tree=h.render();
 assert(tree.some(n=>n.props?.role==='alert'));assert.equal(tree.some(n=>n.type==='iframe'||n.type==='SDK'),false);assert.equal(h.interactive.at(-1),false);assert.equal(h.status.at(-1),'error');
 tree.find(n=>n.type==='button').props.onClick();assert.equal(h.reloads,1);
});
