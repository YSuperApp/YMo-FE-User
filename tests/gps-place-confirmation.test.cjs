const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');
const {test}=require('node:test');
const places=require('../src/features/places/places-model.ts');
const jsx=(type,props)=>({type,props});
function nodes(value){if(!value||typeof value!=='object')return[];if(Array.isArray(value))return value.flatMap(nodes);return[value,...nodes(value.props?.children)];}
function harness({reactId='fixture',inputId}={}){
  const state=[],refs=[],selected=[],reverse=[];let cursor=0,refCursor=0,value='',pendingGps;
  const overlay={claim(){},hide(){},show(){},refresh(){}};
  const modules={
    react:{useState(initial){const i=cursor++;if(!(i in state))state[i]=typeof initial==='function'?initial():initial;
      return[state[i],v=>{state[i]=typeof v==='function'?v(state[i]):v;}];},useRef(initial){return refs[refCursor++]??={current:initial};},
      useEffect:fn=>{fn();},useLayoutEffect:fn=>{fn();},useId:()=>reactId,useImperativeHandle(){}},
    'react/jsx-runtime':{jsx,jsxs:jsx},'react-native':{Platform:{OS:'web'},View:'View',Pressable:'Pressable'},
    'expo-crypto':{randomUUID:()=> 'fixture-session'},'@/components/brand/anchored-overlay':{useAnchoredOverlay:()=>overlay},
    '@/components/brand/text-field':{TextField:'TextField'},'@/components/themed-text':{ThemedText:'Text'},
    '@/components/brand/app-icon':{AppIcon:'Icon'},'@/hooks/use-theme':{useTheme:()=>({})},'@/services/api':{createAppApiClient(){}},
    '@/features/maps/use-map-location':{useMapLocation:(precise,_message,approximate)=>({locating:false,message:'',locate(){pendingGps={precise,approximate};}})},
    './places-client':{createPlacesClient:()=>({reverse:async point=>{reverse.push(point);return{...point,address:'Public landmark address',placeId:'fixture'};}})},
    './use-place-search':{usePlaceSearch:()=>({suggestions:[],status:'idle'})},'./places-model':places,
    './place-map-picker':{PlaceMapPicker:'MapPicker'},'./place-search-popup':{PlaceSearchPopup:'Popup'},
  };
  const exports={};
  const code=ts.transpileModule(fs.readFileSync('src/features/places/place-search-field.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(code,{exports,require:name=>modules[name],AbortController,setTimeout,clearTimeout});
  function render(){cursor=0;refCursor=0;return nodes(exports.PlaceSearchField({nativeID:inputId,label:'Điểm đón',value,onChangeText:next=>{value=next;},onPlaceSelected:place=>selected.push(place),mapPickerRef:{current:null}}));}
  return{render,selected,reverse,begin(){render().find(n=>n.type==='TextField').props.trailing.props.onPress();},get gps(){return pendingGps;},get value(){return value;}};
}
test('coarse GPS opens the map at the actual estimate and changes the field only after confirmation',async()=>{
  const h=harness();h.begin();
  const estimate={latitude:10.7731,longitude:106.698};h.gps.approximate(estimate);
  let picker=h.render().find(n=>n.type==='MapPicker');
  assert.ok(picker);assert.equal(picker.props.title,'Xác nhận vị trí hiện tại');
  assert.equal(picker.props.initialPoint,estimate);assert.equal(h.value,'');assert.equal(h.selected.length,0);assert.equal(h.reverse.length,0);
  picker.props.onClose();assert.equal(h.render().some(n=>n.type==='MapPicker'),false);assert.equal(h.value,'');
  h.begin();h.gps.approximate(estimate);picker=h.render().find(n=>n.type==='MapPicker');
  const adjusted={latitude:10.774,longitude:106.699};picker.props.onPick(adjusted);await new Promise(r=>setImmediate(r));
  assert.equal(h.selected.length,1);assert.equal(h.selected[0].source,'map');assert.equal(h.selected[0].latitude,adjusted.latitude);
  assert.equal(h.value,'Public landmark address');
});
test('a late GPS estimate cannot overwrite a manual address edit',()=>{
  const h=harness();h.begin();
  h.render().find(n=>n.type==='TextField').props.onChangeText('Manual pickup');
  h.gps.approximate({latitude:10.7731,longitude:106.698});
  assert.equal(h.render().some(n=>n.type==='MapPicker'),false);assert.equal(h.value,'Manual pickup');assert.equal(h.selected.length,0);
});

test('place combobox relationships are identical across SSR and client React tree IDs',()=>{
 const server=harness({reactId:':server-tree:',inputId:'ymo-home-destination'}).render().find(n=>n.type==='TextField');
 const client=harness({reactId:':client-tree:',inputId:'ymo-home-destination'}).render().find(n=>n.type==='TextField');
 assert.equal(server.props['aria-controls'],'place-options-ymo-home-destination');
 assert.equal(server.props['aria-controls'],client.props['aria-controls']);
 assert.equal(server.props.nativeID,client.props.nativeID);
 const pickup=harness({inputId:'ymo-edit-pickup'}).render().find(n=>n.type==='TextField');
 const destination=harness({inputId:'ymo-edit-destination'}).render().find(n=>n.type==='TextField');
 assert.notEqual(pickup.props['aria-controls'],destination.props['aria-controls']);
});
