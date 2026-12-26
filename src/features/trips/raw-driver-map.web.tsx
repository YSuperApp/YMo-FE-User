import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Map as LeafletMap, CircleMarker } from 'leaflet';
import './raw-driver-map.css';
import { ActionButton } from '@/components/brand/action-button';
import { DetailModal } from '@/components/brand/detail-modal';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { MapPoint } from '../maps/map-model';
import { rawDriverMapAllowed } from './raw-driver-map-policy';

const subscribe=()=>()=>{};
const snapshot=()=>rawDriverMapAllowed(process.env.EXPO_PUBLIC_API_BASE_URL,window.location.hostname,
  process.env.EXPO_PUBLIC_TRACKING_OSM_MODE,process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_MODE);
const serverSnapshot=()=>false;
export const useRawDriverMapAvailable=()=>useSyncExternalStore(subscribe,snapshot,serverSnapshot);

type MapState={map:LeafletMap;leaflet:typeof import('leaflet')};
function DriverGpsMap({driver}:{driver:MapPoint}) {
  const theme=useTheme();
  const container=useRef<HTMLDivElement>(null);
  const marker=useRef<CircleMarker|null>(null);
  const [loaded,setLoaded]=useState<MapState|null>(null);
  const [status,setStatus]=useState<'loading'|'ready'|'tile-error'|'error'>('loading');
  const [follow,setFollow]=useState(true);
  const lat=driver.latitude,lng=driver.longitude;
  useEffect(()=>{
    let active=true,map:LeafletMap|undefined,hadTileError=false;
    const timer=setTimeout(()=>{if(active)setStatus(s=>s==='loading'?'error':s);},25000);
    // Import only when the user explicitly opens the GPS map; never render it during SSR.
    void import('leaflet').then(leaflet=>{
      if(!active||!container.current)return;
      map=leaflet.map(container.current,{minZoom:12,maxZoom:18,zoomControl:true,scrollWheelZoom:false,attributionControl:true});
      map.on('dragstart',()=>{if(active)setFollow(false);});
      const tiles=leaflet.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
        attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
        maxZoom:18,keepBuffer:0,updateWhenIdle:true,updateWhenZooming:false,referrerPolicy:'strict-origin-when-cross-origin',
      });
      tiles.on('loading',()=>{hadTileError=false;});
      tiles.on('tileerror',()=>{hadTileError=true;if(active)setStatus('tile-error');});
      tiles.on('load',()=>{clearTimeout(timer);if(active)setStatus(hadTileError?'tile-error':'ready');});
      tiles.addTo(map);
      map.attributionControl?.setPrefix(false);
      setLoaded({map,leaflet});
    }).catch(()=>{clearTimeout(timer);if(active)setStatus('error');});
    return ()=>{active=false;clearTimeout(timer);map?.remove();marker.current=null;};
  },[]);
  useEffect(()=>{
    if(!loaded)return;
    const {map,leaflet}=loaded;
    const point:[number,number]=[lat,lng];
    if(!marker.current){
      map.setView(point,16);
      marker.current=leaflet.circleMarker(point,{radius:10,color:'#FFFFFF',weight:3,fillColor:'#16805D',fillOpacity:1,interactive:false}).addTo(map);
    }else marker.current.setLatLng(point);
    if(follow)map.panInside(point,{padding:[48,48],animate:false});
  },[loaded,lat,lng,follow]);
  return <View style={styles.mapPanel}>
    <div ref={container} data-ymo-raw-driver-map="osm" role="region" aria-label="Bản đồ GPS tài xế OpenStreetMap"
      style={{width:'100%',height:300,borderRadius:14,overflow:'hidden',backgroundColor:theme.background}}/>
    {status==='loading'&&<ThemedText type="small" themeColor="textSecondary">Đang tải OpenStreetMap…</ThemedText>}
    {(status==='error'||status==='tile-error')&&<ThemedText type="small" themeColor="textSecondary">Bản đồ chưa tải đầy đủ. Vị trí GPS và trạng thái chuyến vẫn cập nhật.</ThemedText>}
    <View style={styles.legend}><View style={styles.dot}/><ThemedText type="small" themeColor="textSecondary">Vị trí GPS tài xế</ThemedText></View>
    {!follow&&<ActionButton variant="secondary" label="Theo dõi lại GPS" onPress={()=>{loaded?.map.panTo([lat,lng],{animate:false});setFollow(true);}}/>}
  </View>;
}

// Only original driver GPS enters this view. Never pass Google pickup/destination, road, route or place details.
export function RawDriverMap({driver}:{driver:MapPoint|undefined}) {
  const available=useRawDriverMapAvailable();
  const [visible,setVisible]=useState(false);
  if(!available)return null;
  return <View style={styles.mapPanel}>
    <ActionButton variant="secondary" icon="map" label="Xem vị trí tài xế" disabled={!driver} onPress={()=>setVisible(true)}/>
    <DetailModal visible={visible} title="Vị trí GPS tài xế" onClose={()=>setVisible(false)}>
      <ThemedText type="small" themeColor="textSecondary">Bản đồ thử nghiệm DEV chỉ hiển thị GPS của tài xế; không có tuyến đường hoặc điểm đón từ Google.</ThemedText>
      {visible&&driver?<DriverGpsMap driver={driver}/>:<ThemedText>Đang chờ GPS mới từ tài xế.</ThemedText>}
    </DetailModal>
  </View>;
}
const styles=StyleSheet.create({
  mapPanel:{gap:10},legend:{flexDirection:'row',alignItems:'center',gap:8},dot:{width:11,height:11,borderRadius:6,backgroundColor:'#16805D'},
});
