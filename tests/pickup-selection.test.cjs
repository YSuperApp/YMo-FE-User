const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const places=require('../src/features/places/places-model.ts');
function harness(gpsPending=false,initial){
 const states=[],refs=[],effects=[];let cursor=0,rc=0,gps,reverseResolve,reverseReject,searchResolve;
 const client={reverse:()=>new Promise((resolve,reject)=>{reverseResolve=resolve;reverseReject=reject;}),search:()=>new Promise(r=>{searchResolve=r;}),details:async id=>({latitude:10.8,longitude:106.7,placeId:id,address:'Địa chỉ mới'})};
 const react={useState(v){const i=cursor++;if(!(i in states))states[i]=typeof v==='function'?v():v;return[states[i],v=>states[i]=typeof v==='function'?v(states[i]):v];},useRef(v){return refs[rc++]??={current:v};},useCallback:fn=>fn,useEffect:fn=>effects.push(fn)};
 const modules={react,'expo-crypto':{randomUUID:()=> 'synthetic'},'@/services/api':{},'@/features/places/places-client':{createPlacesClient:()=>client},'@/features/places/places-model':places,'@/features/places/use-place-search':{usePlaceSearch:()=>({suggestions:[],status:'idle'})},'@/features/maps/use-map-location':{useMapLocation:(precise,_msg,approximate)=>{gps={precise,approximate};return{locate:async()=>{},locating:gpsPending,message:''};}}};
 const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/features/pickup/use-pickup-selection.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports,require:n=>modules[n],AbortController});
 let h;function render(){cursor=0;rc=0;effects.length=0;h=exports.usePickupSelection(initial);if(!refs.started){refs.started=true;effects.forEach(fn=>fn());}return h;}
 render();return{render,get gps(){return gps;},reverse:v=>reverseResolve(v),rejectReverse:()=>reverseReject(Error('PLACES_UNAVAILABLE')),search:v=>searchResolve(v)};
}
test('GPS yields a candidate, reverse lookup preserves exact coordinates and stale GPS cannot replace manual edits',async()=>{
 const h=harness();await Promise.resolve();const point={latitude:10.77,longitude:106.69};h.gps.approximate(point);
 let state=h.render();assert.equal(state.selection.latitude,point.latitude);assert.equal(state.selection.source,'gps');
 assert.equal(state.query,'');assert.equal(state.resolvingAddress,true);
 h.reverse({latitude:0,longitude:0,address:'Địa chỉ hiện tại',placeId:'reverse'});await Promise.resolve();await Promise.resolve();
 state=h.render();assert.equal(state.selection.latitude,point.latitude);assert.equal(state.query,'Địa chỉ hiện tại');assert.equal(state.error,'');
 state.changeQuery('Địa chỉ khác');h.gps.precise(point);state=h.render();assert.equal(state.selection,null);assert.equal(state.query,'Địa chỉ khác');
});
test('failed reverse lookup is explicit and retry populates the street address without changing GPS coordinates',async()=>{
 const h=harness();await Promise.resolve();h.gps.precise({latitude:10.77,longitude:106.69});
 h.rejectReverse();await new Promise(resolve=>setImmediate(resolve));
 let state=h.render();assert.equal(state.query,'');assert.equal(state.resolvingAddress,false);assert.equal(state.canRetryAddress,true);assert.match(state.error,/địa chỉ/);
 state.retryAddress();assert.equal(h.render().resolvingAddress,true);
 h.reverse({address:'123 Đường Lê Lợi, Bến Thành, TP.HCM',placeId:'street',latitude:0,longitude:0});await new Promise(resolve=>setImmediate(resolve));
 state=h.render();assert.equal(state.query,'123 Đường Lê Lợi, Bến Thành, TP.HCM');assert.equal(state.selection.latitude,10.77);assert.equal(state.selection.longitude,106.69);assert.equal(state.error,'');assert.equal(state.canRetryAddress,false);
});
test('no reverse result leaves an editable address field and never shows the generic GPS label',async()=>{
 const h=harness();await Promise.resolve();h.gps.precise({latitude:10.77,longitude:106.69});h.reverse(null);await new Promise(resolve=>setImmediate(resolve));
 let state=h.render();assert.equal(state.query,'');assert.equal(state.canRetryAddress,true);assert.match(state.error,/địa chỉ/);
 state.changeQuery('Địa chỉ tự nhập');state=h.render();assert.equal(state.canRetryAddress,false);assert.equal(state.resolvingAddress,false);assert.equal(state.query,'Địa chỉ tự nhập');
});
test('restoring an older GPS-only pickup resolves its address instead of restoring the generic label',async()=>{
 const initial={latitude:10.77,longitude:106.69,label:'Vị trí hiện tại',source:'gps',placeId:null,address:null};
 const h=harness(false,initial);assert.equal(h.render().query,'');await Promise.resolve();assert.equal(h.render().resolvingAddress,true);
 h.reverse({address:'123 Lê Lợi, TP.HCM',placeId:'street'});await new Promise(resolve=>setImmediate(resolve));
 assert.equal(h.render().query,'123 Lê Lợi, TP.HCM');assert.equal(h.render().selection.source,'gps');
});
test('manual pickup selection proceeds even when the older GPS request is still pending',async()=>{
 const h=harness(true);await Promise.resolve();assert.equal(h.render().locating,true);
 h.render().changeQuery('Chợ Bến Thành');let state=h.render();assert.equal(state.locating,false);
 const pending=state.findAddress();h.search([{placeId:'market',label:'Chợ Bến Thành'}]);await pending;
 state=h.render();assert.equal(state.selection.placeId,'market');assert.equal(state.locating,false);
 h.gps.precise({latitude:9,longitude:105});assert.equal(h.render().selection.placeId,'market');
});
test('search relocates to resolved coordinates; a late result cannot overwrite a newer query or map selection',async()=>{
 const h=harness();let state=h.render();state.changeQuery('Nhà thờ');state=h.render();
 const searching=state.findAddress();h.search([{placeId:'cathedral',label:'Nhà thờ Đức Bà'}]);await searching;
 state=h.render();assert.equal(state.selection.placeId,'cathedral');assert.equal(state.point.latitude,10.8);
 state.changeQuery('Địa chỉ A');state=h.render();const old=state.findAddress();
 state.changeQuery('Địa chỉ B');h.search([{placeId:'old',label:'Địa chỉ cũ'}]);await old;
 state=h.render();assert.equal(state.query,'Địa chỉ B');assert.equal(state.selection,null);
 state.pickOnMap({latitude:10.76,longitude:106.68});state=h.render();assert.equal(state.selection.source,'map');
 state.changeQuery('Địa chỉ C');h.reverse({address:'Phản hồi cũ',placeId:'reverse'});await Promise.resolve();await Promise.resolve();
 assert.equal(h.render().query,'Địa chỉ C');assert.equal(h.render().selection,null);
});
