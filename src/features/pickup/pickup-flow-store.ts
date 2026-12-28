import {isMapPoint} from '../maps/map-model.ts';
import {selectionMatches, type PlaceSelection} from '../places/places-model.ts';

type Storage = {getItem:(key:string)=>string|null; setItem:(key:string,value:string)=>void; removeItem:(key:string)=>void};
export type PendingPickup = {id:string; destination:string; destinationPlace?:PlaceSelection; pickupPlace?:PlaceSelection};
const key='ymo.pickup-flow.v1', lifetime=30*60*1000;
function tabStorage():Storage|undefined {try{return typeof window==='undefined'?undefined:window.sessionStorage;}catch{return undefined;}}
function safePlace(value:unknown):PlaceSelection|undefined {
  if(!isMapPoint(value))return;
  const p=value as PlaceSelection;
  if(typeof p.label!=='string'||!p.label.trim()||p.label.length>200||!['search','gps','map'].includes(p.source)||
    !(p.placeId===null||typeof p.placeId==='string'&&p.placeId.length<=512)||!(p.address===null||typeof p.address==='string'&&p.address.length<=1000))return;
  return {latitude:p.latitude,longitude:p.longitude,label:p.label,placeId:p.placeId,address:p.address,source:p.source};
}
export function createPickupFlowStore(storage:()=>Storage|undefined=tabStorage,now=Date.now){
  let sequence=0;
  let state:{pending:PendingPickup|null;hydrated:boolean}={pending:null,hydrated:false};
  const server=state,listeners=new Set<()=>void>();
  function save(pending:PendingPickup|null){
    state={pending,hydrated:true};
    try{if(pending)storage()?.setItem(key,JSON.stringify({version:1,savedAt:now(),pending}));else storage()?.removeItem(key);}catch{}
    listeners.forEach(fn=>fn());
  }
  return {
    getSnapshot:()=>state,getServerSnapshot:()=>server,
    subscribe(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn);};},
    restore(){
      if(state.hydrated)return;
      let pending:PendingPickup|null=null;
      try{
        const raw=storage()?.getItem(key),saved=raw?JSON.parse(raw):null;
        const p=saved?.pending;
        if(saved?.version===1&&typeof saved.savedAt==='number'&&saved.savedAt<=now()&&now()-saved.savedAt<lifetime&&
          typeof p?.id==='string'&&p.id.length<=100&&typeof p.destination==='string'&&p.destination.trim()&&p.destination.length<=200){
          const destinationPlace=safePlace(p.destinationPlace);
          pending={id:p.id,destination:p.destination.trim(),destinationPlace:selectionMatches(p.destination,destinationPlace)?destinationPlace:undefined,pickupPlace:safePlace(p.pickupPlace)};
        }
      }catch{}
      // Restoring must not renew the saved destination's lifetime.
      state={pending,hydrated:true};if(!pending)try{storage()?.removeItem(key);}catch{}
      listeners.forEach(fn=>fn());
    },
    start(destination:string,place?:PlaceSelection){
      if(!destination.trim()||destination.length>200)return false;
      const selected=safePlace(place);
      save({id:`${now()}-${++sequence}`,destination:destination.trim(),destinationPlace:selectionMatches(destination,selected)?selected:undefined});return true;
    },
    setPickup(place:PlaceSelection){const selected=safePlace(place);if(state.pending&&selected)save({...state.pending,pickupPlace:selected});},
    clear(){save(null);},
  };
}
