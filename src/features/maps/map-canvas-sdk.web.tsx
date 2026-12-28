import { useEffect, useRef, useState } from 'react';
import { InitialMapPoint, isMapPoint, type MapCanvasProps } from './map-model';
import { loadGoogleMaps, onGoogleMapsFailure, type GoogleMap, type GoogleMapsLibrary, type GoogleDriverCircle } from './google-maps-loader.web';
import { drawGoogleRoute } from './google-map-route';

export function GoogleSdkCanvas({ point, selectionMode, centerPinSelection, pickupPoint, destinationPoint, driverPoint, route, serverRoute, path, trackingFollow, onTrackingInteraction, onRouteStatus, onSelect, onStatus }: MapCanvasProps) {
  const container = useRef<HTMLDivElement>(null);
  const driverFitted=useRef(false);
  const driverMarker=useRef<GoogleDriverCircle|null>(null);
  const pointCentered=useRef(false);
  const tracking=trackingFollow!==undefined;
  const [loaded, setLoaded] = useState<{ map: GoogleMap; maps: GoogleMapsLibrary } | null>(null);
  useEffect(() => {
    let active = true;
    let failed = false;
    const listeners: { remove: () => void }[] = [];
    const fail = () => { failed = true; if (active) onStatus('error'); };
    const unsubscribe = onGoogleMapsFailure(fail);
    const timer = setTimeout(fail, 25000);
    onStatus('loading');
    void loadGoogleMaps(process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY).then(maps => {
      if (!active || !container.current) return;
      const map = new maps.Map(container.current, {
        center: { lat: InitialMapPoint.latitude, lng: InitialMapPoint.longitude }, zoom: 13,
        mapTypeControl: false, streetViewControl: false, fullscreenControl: false,
        gestureHandling: centerPinSelection?'greedy':'cooperative', clickableIcons: false,
        ...(centerPinSelection?{zoomControl:false,cameraControl:false}:{}),
      });
      listeners.push(map.addListener('tilesloaded', () => {
        clearTimeout(timer); if (active && !failed) onStatus('ready');
      }));
      listeners.push(map.addListener('click', event => {
        if (!active || centerPinSelection || !event.latLng) return;
        const next = { latitude: event.latLng.lat(), longitude: event.latLng.lng() };
        if (isMapPoint(next)) onSelect(next);
      }));
      if(centerPinSelection)listeners.push(map.addListener('dragend',()=>{
        if(!active)return;const center=map.getCenter?.();if(!center)return;
        const next={latitude:center.lat(),longitude:center.lng()};if(isMapPoint(next))onSelect(next);
      }));
      pointCentered.current=false;
      setLoaded({ map, maps });
    }).catch(fail);
    return () => { active = false; clearTimeout(timer); unsubscribe(); listeners.forEach(l => l.remove()); };
  }, [onSelect, onStatus, centerPinSelection]);
  useEffect(() => {
    if (!loaded || !point) return;
    const center = { lat: point.latitude, lng: point.longitude };
    loaded.map.panTo(center);
    if(!centerPinSelection||!pointCentered.current)loaded.map.setZoom(16);
    pointCentered.current=true;
    if(centerPinSelection)return;
    const marker = new loaded.maps.Circle({
      map: loaded.map, center, radius: 16, strokeColor: '#FFFFFF', strokeWeight: 3,
      fillColor: '#0077F5', fillOpacity: 1, clickable: !!selectionMode, draggable: !!selectionMode,
    });
    const drag = selectionMode ? marker.addListener?.('dragend', event => {
      if (!event.latLng) return;
      const next = {latitude:event.latLng.lat(),longitude:event.latLng.lng()};
      if (isMapPoint(next)) onSelect(next);
    }) : undefined;
    return () => {drag?.remove(); marker.setMap(null);};
  }, [loaded, point, selectionMode, centerPinSelection, onSelect]);
  useEffect(() => {
    if (!loaded) return;
    const points = [pickupPoint, destinationPoint].filter(isMapPoint);
    const markers = [pickupPoint, destinationPoint].flatMap((stop, index) => stop ? [new loaded.maps.Circle({
      map: loaded.map, center: { lat: stop.latitude, lng: stop.longitude }, radius: 20,
      strokeColor: '#FFFFFF', strokeWeight: 3, fillColor: index === 0 ? '#0077F5' : '#FF9400', fillOpacity: 1, clickable: false,
    })] : []);
    if (!tracking && points.length === 2) loaded.map.fitBounds({
      north: Math.max(...points.map(p => p.latitude)), south: Math.min(...points.map(p => p.latitude)),
      east: Math.max(...points.map(p => p.longitude)), west: Math.min(...points.map(p => p.longitude)),
    }, 48);
    else if (!tracking && points[0]) { loaded.map.panTo({ lat: points[0].latitude, lng: points[0].longitude }); loaded.map.setZoom(16); }
    return () => markers.forEach(marker => marker.setMap(null));
  }, [loaded, pickupPoint, destinationPoint, tracking]);
  useEffect(()=>{
    if(!loaded||!onTrackingInteraction)return;
    const listener=loaded.map.addListener('dragstart',onTrackingInteraction);
    return ()=>listener.remove();
  },[loaded,onTrackingInteraction]);
  useEffect(()=>{
    if(!loaded)return;
    return ()=>{driverMarker.current?.setMap(null);driverMarker.current=null;driverFitted.current=false;};
  },[loaded]);
  useEffect(()=>{
    if(!loaded)return;
    if(!driverPoint){
      driverMarker.current?.setMap(null);driverMarker.current=null;driverFitted.current=false;return;
    }
    const center={lat:driverPoint.latitude,lng:driverPoint.longitude};
    if(driverMarker.current)driverMarker.current.setCenter(center);
    else driverMarker.current=new loaded.maps.Circle({map:loaded.map,center,radius:20,strokeColor:'#FFFFFF',strokeWeight:3,fillColor:'#16805D',fillOpacity:1,clickable:false});
  },[loaded,driverPoint]);
  useEffect(()=>{
    if(!loaded)return;
    if(tracking?!trackingFollow:(!driverPoint||driverFitted.current))return;
    const stops=[driverPoint,pickupPoint,destinationPoint].filter(isMapPoint);
    if(!stops.length)return;
    const north=Math.max(...stops.map(p=>p.latitude)),south=Math.min(...stops.map(p=>p.latitude));
    const east=Math.max(...stops.map(p=>p.longitude)),west=Math.min(...stops.map(p=>p.longitude));
    if(north-south>0.0006||east-west>0.0006)loaded.map.fitBounds({north,south,east,west},48);
    else{loaded.map.panTo({lat:(north+south)/2,lng:(east+west)/2});loaded.map.setZoom(16);}
    driverFitted.current=!!driverPoint;
  },[loaded,driverPoint,pickupPoint,destinationPoint,tracking,trackingFollow]);
  useEffect(() => {
    if (!loaded || !route || serverRoute) return;
    return drawGoogleRoute(loaded.maps, loaded.map, route, onRouteStatus);
  }, [loaded, route, serverRoute, onRouteStatus]);
  useEffect(() => {
    if (!loaded || !path || path.length < 2 || !serverRoute) return;
    const {map,maps}=loaded;
    const points=path.map(p=>({lat:p.latitude,lng:p.longitude}));
    const line=new maps.Polyline({map,path:points,strokeColor:'#0077F5',strokeOpacity:1,strokeWeight:5});
    const markers=[pickupPoint ? null : points[0], destinationPoint ? null : points[points.length-1]].flatMap((center,index)=>center ?
      [new maps.Circle({map,center,radius:20,strokeColor:'#FFFFFF',strokeWeight:3,fillColor:index===0?'#0077F5':'#FF9400',fillOpacity:1,clickable:false})] : []);
    const bounds=[...points,...[pickupPoint,destinationPoint].filter(isMapPoint).map(p=>({lat:p.latitude,lng:p.longitude}))];
    map.fitBounds({north:Math.max(...bounds.map(p=>p.lat)),south:Math.min(...bounds.map(p=>p.lat)),east:Math.max(...bounds.map(p=>p.lng)),west:Math.min(...bounds.map(p=>p.lng))},48);
    onRouteStatus?.('ready');
    return ()=>{line.setMap(null); markers.forEach(marker=>marker.setMap(null));};
  },[loaded,path,serverRoute,pickupPoint,destinationPoint,onRouteStatus]);
  return <div ref={container} data-ymo-map-mode="sdk" role="region" aria-label="Bản đồ Google Maps" style={{ width: '100%', height: '100%' }} />;
}
