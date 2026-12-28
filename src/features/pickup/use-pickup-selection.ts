import {useCallback,useEffect,useRef,useState} from 'react';
import {randomUUID} from 'expo-crypto';
import {createAppApiClient} from '@/services/api';
import {createPlacesClient} from '@/features/places/places-client';
import {currentLocationSelection,type PlaceSelection,type PlaceSuggestion} from '@/features/places/places-model';
import {usePlaceSearch} from '@/features/places/use-place-search';
import {useMapLocation} from '@/features/maps/use-map-location';
import type {MapPoint} from '@/features/maps/map-model';

export function usePickupSelection(initial?:PlaceSelection){
  const [client]=useState(()=>createPlacesClient(createAppApiClient));
  const [token,setToken]=useState(randomUUID);
  const [query,setQuery]=useState(initial&&initial.source!=='search'?initial.address?.trim().slice(0,200)??'':initial?.label??'');
  const [selection,setSelection]=useState<PlaceSelection|null>(initial??null);
  const [point,setPoint]=useState<MapPoint|null>(initial??null);
  const [focused,setFocused]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [gpsActive,setGpsActive]=useState(false);
  const [resolvingAddress,setResolvingAddress]=useState(false),[addressFailed,setAddressFailed]=useState(false);
  const epoch=useRef(0),gpsEpoch=useRef(-1),request=useRef<AbortController|null>(null),active=useRef(false),started=useRef(false);
  useEffect(()=>{active.current=true;return()=>{active.current=false;request.current?.abort();};},[]);
  const pickPoint=useCallback((coordinate:MapPoint,source:'gps'|'map')=>{
    const id=++epoch.current;request.current?.abort();const controller=new AbortController();request.current=controller;
    const next=source==='gps'?currentLocationSelection(coordinate):{...coordinate,label:'Điểm đón trên bản đồ',placeId:null,address:null,source:'map' as const};
    setPoint(coordinate);setSelection(next);setQuery('');setFocused(false);setError('');setBusy(false);setGpsActive(false);setResolvingAddress(true);setAddressFailed(false);
    void client.reverse(coordinate,controller.signal).then(location=>{
      if(!active.current||id!==epoch.current)return;
      if(!location?.address?.trim())throw new Error('ADDRESS_UNAVAILABLE');
      // Reverse geocoding supplies a label, never replaces the chosen coordinates.
      const label=location.address.trim().slice(0,200);
      setSelection({...next,address:location.address,label});setQuery(label);
    }).catch(()=>{
      if(active.current&&id===epoch.current){setAddressFailed(true);setError('Chưa tra được địa chỉ điểm đón. Bạn có thể thử lại hoặc nhập địa chỉ.');}
    }).finally(()=>{if(active.current&&id===epoch.current)setResolvingAddress(false);});
  },[client]);
  const receiveGps=(coordinate:MapPoint)=>{if(active.current&&gpsEpoch.current===epoch.current)pickPoint(coordinate,'gps');};
  const gps=useMapLocation(receiveGps,'',receiveGps);
  function locate(){gpsEpoch.current=++epoch.current;request.current?.abort();setError('');setBusy(false);setFocused(false);setGpsActive(true);setSelection(null);setQuery('');setResolvingAddress(false);setAddressFailed(false);void gps.locate();}
  useEffect(()=>{
    if(started.current)return;started.current=true;
    const version=epoch.current;
    void Promise.resolve().then(()=>{
      if(!active.current||version!==epoch.current)return;
      if(!initial)locate();
      else if(initial.source!=='search'&&!initial.address?.trim())pickPoint(initial,initial.source);
    });
  });
  function changeQuery(value:string){epoch.current++;request.current?.abort();setQuery(value);setSelection(null);setFocused(true);setError('');setBusy(false);setGpsActive(false);setResolvingAddress(false);setAddressFailed(false);}
  const search=usePlaceSearch(client,query,token,focused&&!busy);
  async function findAddress(suggestion?:PlaceSuggestion){
    if(!suggestion&&query.trim().length<2){setError('Vui lòng nhập địa chỉ điểm đón để tìm kiếm.');return;}
    const id=++epoch.current;request.current?.abort();const controller=new AbortController();request.current=controller;
    setBusy(true);setError('');setFocused(false);setSelection(null);setGpsActive(false);setResolvingAddress(false);setAddressFailed(false);
    try{
      const item=suggestion??(await client.search(query,token,controller.signal))[0];
      if(!active.current||id!==epoch.current)return;
      if(!item){setError('Chưa tìm thấy địa chỉ. Vui lòng nhập cụ thể hơn hoặc chọn trên bản đồ.');return;}
      const location=await client.details(item.placeId,token,controller.signal);
      if(!active.current||id!==epoch.current)return;
      const next={...location,label:item.label.slice(0,200),source:'search' as const};
      setSelection(next);setPoint({latitude:next.latitude,longitude:next.longitude});setQuery(next.label);setToken(randomUUID());
    }catch{if(active.current&&id===epoch.current)setError('Chưa tìm được vị trí. Vui lòng thử lại hoặc chọn trên bản đồ.');}
    finally{if(active.current&&id===epoch.current)setBusy(false);}
  }
  const pickOnMap=useCallback((coordinate:MapPoint)=>pickPoint(coordinate,'map'),[pickPoint]);
  function retryAddress(){if(selection&&selection.source!=='search'&&!resolvingAddress)pickPoint(selection,selection.source);}
  return {query,selection,point,focused,setFocused,changeQuery,findAddress,pickOnMap,locate,
    resolvingAddress,canRetryAddress:addressFailed&&!!selection,retryAddress,
    busy,locating:gps.locating&&gpsActive,error:error||(!selection&&!focused&&!busy?gps.message:''),suggestions:search.suggestions,searchStatus:search.status};
}
