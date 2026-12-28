const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');
const {test}=require('node:test');
const {isMapPoint}=require('../src/features/maps/map-model.ts');
const point={latitude:10.7731,longitude:106.698};
function harness({accuracy=8,permission=async()=>({granted:true}),position=async()=>({coords:{...point,accuracy}})}={}){
  const state=[],refs=[],timers=new Map(),located=[],approximate=[],cleanups=[];
  let cursor=0,refCursor=0,nextTimer=0,positionCalls=0;
  const exports={};
  const modules={
    react:{useState(initial){const i=cursor++;if(!(i in state))state[i]=initial;return[state[i],value=>{state[i]=value;}];},
      useRef(initial){return refs[refCursor++]??={current:initial};},useEffect(effect){if(!cleanups.length)cleanups.push(effect());}},
    'expo-location':{Accuracy:{High:'high'},requestForegroundPermissionsAsync:permission,
      getCurrentPositionAsync:()=>{positionCalls++;return position();}},'./map-model':{isMapPoint},
  };
  const code=ts.transpileModule(fs.readFileSync('src/features/maps/use-map-location.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
  vm.runInNewContext(code,{exports,require:name=>modules[name],
    setTimeout:fn=>{const i=++nextTimer;timers.set(i,fn);return i;},clearTimeout:i=>timers.delete(i)});
  const render=()=>{cursor=0;refCursor=0;return exports.useMapLocation(p=>located.push(p),'GPS ready',p=>approximate.push(p));};
  return{render,located,approximate,timers,get positionCalls(){return positionCalls;},unmount:()=>cleanups.forEach(fn=>fn?.())};
}
test('a coarse GPS coordinate is available for map confirmation instead of silently disappearing',async()=>{
  for(const accuracy of [1800,null,NaN]){
    const h=harness({accuracy});await h.render().locate();
    assert.equal(h.located.length,0);assert.equal(h.approximate.length,1);
    assert.equal(h.approximate[0].latitude,point.latitude);assert.equal(h.approximate[0].longitude,point.longitude);
    assert.equal(h.render().message,'');assert.equal(h.render().locating,false);assert.equal(h.timers.size,0);
  }
});
test('permission lookup is bounded and a late permission reply cannot update the address',async()=>{
  let allow;
  const h=harness({permission:()=>new Promise(resolve=>{allow=resolve;})});
  const pending=h.render().locate();
  assert.equal(h.timers.size,1,'permission phase must share the GPS deadline');
  [...h.timers.values()][0]();await pending;
  assert.equal(h.render().locating,false);assert.ok(h.render().message.includes('Chưa lấy được vị trí'));
  allow({granted:true});await Promise.resolve();
  assert.equal(h.positionCalls,0);assert.equal(h.located.length,0);assert.equal(h.approximate.length,0);
});
test('precise GPS fills the coordinate once; denial and unmount never publish a location',async()=>{
  const good=harness();await good.render().locate();assert.equal(good.located.length,1);assert.equal(good.approximate.length,0);
  const denied=harness({permission:async()=>({granted:false})});await denied.render().locate();
  assert.equal(denied.positionCalls,0);assert.ok(denied.render().message.includes('Chưa có quyền vị trí'));
  let reply;
  const gone=harness({position:()=>new Promise(resolve=>{reply=resolve;})});
  const pending=gone.render().locate();await new Promise(resolve=>setImmediate(resolve));gone.unmount();
  reply({coords:{...point,accuracy:8}});await pending;
  assert.equal(gone.located.length,0);assert.equal(gone.approximate.length,0);
});
