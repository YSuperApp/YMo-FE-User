import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { InitialMapPoint, isMapPoint, type MapCanvasProps } from './map-model';

export const MapSupportsPointSelection = true;
export function MapCanvas({ point, pickupPoint, destinationPoint, driverPoint, path, selectionMode, centerPinSelection, trackingFollow, onTrackingInteraction, onSelect, onStatus }: MapCanvasProps) {
  const map = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const driverFitted = useRef(false);
  const userPanning=useRef(false),cameraCenter=useRef(InitialMapPoint);
  const tracking=trackingFollow!==undefined;
  const watchdog = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const requiresDevelopmentBuild = Platform.OS === 'ios' && Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
  useEffect(() => {
    if (requiresDevelopmentBuild) { onStatus('error'); return; }
    watchdog.current = setTimeout(() => onStatus('error'), 25000);
    return () => clearTimeout(watchdog.current);
  }, [onStatus, requiresDevelopmentBuild]);
  useEffect(() => {
    if (point) {
      if(centerPinSelection)map.current?.animateCamera({center:point}, {duration:250});
      else map.current?.animateToRegion({ ...point, latitudeDelta: 0.008, longitudeDelta: 0.008 }, 300);
    }
  }, [point,centerPinSelection]);
  useEffect(() => {
    if (!ready||tracking) return;
    const stops = [...(path ?? []), pickupPoint, destinationPoint].filter(isMapPoint);
    if (stops.length >= 2) map.current?.fitToCoordinates(stops, { edgePadding: { top: 48, right: 48, bottom: 48, left: 48 }, animated: true });
    else if (stops[0]) map.current?.animateToRegion({ ...stops[0], latitudeDelta: 0.008, longitudeDelta: 0.008 }, 300);
  }, [ready, pickupPoint, destinationPoint, path, tracking]);
  useEffect(() => {
    if(!driverPoint)driverFitted.current=false;
    if(!ready||(tracking?!trackingFollow:(!driverPoint||driverFitted.current)))return;
    const stops=[driverPoint,pickupPoint,destinationPoint].filter(isMapPoint);
    if(!stops.length)return;
    const north=Math.max(...stops.map(p=>p.latitude)),south=Math.min(...stops.map(p=>p.latitude));
    const east=Math.max(...stops.map(p=>p.longitude)),west=Math.min(...stops.map(p=>p.longitude));
    if(north-south>0.0006||east-west>0.0006)
      map.current?.fitToCoordinates(stops,{edgePadding:{top:48,right:48,bottom:48,left:48},animated:true});
    else map.current?.animateToRegion({latitude:(north+south)/2,longitude:(east+west)/2,latitudeDelta:0.008,longitudeDelta:0.008},300);
    driverFitted.current=!!driverPoint;
  },[ready,driverPoint,pickupPoint,destinationPoint,tracking,trackingFollow]);
  if (requiresDevelopmentBuild) return <View style={StyleSheet.absoluteFill} />;
  return <MapView ref={map} provider={PROVIDER_GOOGLE} style={StyleSheet.absoluteFill}
    initialRegion={{ ...InitialMapPoint, latitudeDelta: 0.06, longitudeDelta: 0.06 }}
    onMapReady={() => {
      clearTimeout(watchdog.current); setReady(true); onStatus('ready');
      if (point) map.current?.animateToRegion({ ...point, latitudeDelta: 0.008, longitudeDelta: 0.008 }, 300);
    }} showsUserLocation={false} zoomControlEnabled={!centerPinSelection}
    onPanDrag={()=>{userPanning.current=true;onTrackingInteraction?.();}}
    onRegionChangeComplete={(region,details)=>{
      const next={latitude:region.latitude,longitude:region.longitude},previous=cameraCenter.current;cameraCenter.current=next;
      if(details?.isGesture)onTrackingInteraction?.();
      const moved=userPanning.current||details?.isGesture;userPanning.current=false;
      if(centerPinSelection&&moved&&isMapPoint(next)&&(Math.abs(next.latitude-previous.latitude)>1e-7||Math.abs(next.longitude-previous.longitude)>1e-7))onSelect(next);
    }}
    onPress={event => { if (!centerPinSelection&&isMapPoint(event.nativeEvent.coordinate)) onSelect(event.nativeEvent.coordinate); }}>
    {point && !centerPinSelection && <Marker coordinate={point} title="Vị trí trên bản đồ" draggable={selectionMode}
      onDragEnd={event => { if (selectionMode && isMapPoint(event.nativeEvent.coordinate)) onSelect(event.nativeEvent.coordinate); }} />}
    {path && path.length >= 2 && <Polyline coordinates={path} strokeColor="#0077F5" strokeWidth={5} />}
    {!pickupPoint && path && path[0] && <Marker coordinate={path[0]} title="Đầu tuyến đường" pinColor="#0077F5" />}
    {!destinationPoint && path && path[path.length-1] && <Marker coordinate={path[path.length-1]} title="Cuối tuyến đường" pinColor="#FF9400" />}
    {driverPoint && <Marker coordinate={driverPoint} title="Tài xế" pinColor="#16805D" />}
    {pickupPoint && <Marker coordinate={pickupPoint} title="Điểm đón" pinColor="#0077F5" />}
    {destinationPoint && <Marker coordinate={destinationPoint} title="Điểm đến" pinColor="#FF9400" />}
  </MapView>;
}
