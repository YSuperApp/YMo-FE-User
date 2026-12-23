import { useEffect, useRef, useState } from 'react';
import { InitialMapPoint, isMapPoint, type MapCanvasProps } from './map-model';
import { loadGoogleMaps, onGoogleMapsFailure, type GoogleMap, type GoogleMapsLibrary } from './google-maps-loader.web';
import { drawGoogleRoute } from './google-map-route';

export function GoogleSdkCanvas({ point, pickupPoint, destinationPoint, route, onRouteStatus, onSelect, onStatus }: MapCanvasProps) {
  const container = useRef<HTMLDivElement>(null);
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
        gestureHandling: 'cooperative', clickableIcons: false,
      });
      listeners.push(map.addListener('tilesloaded', () => {
        clearTimeout(timer); if (active && !failed) onStatus('ready');
      }));
      listeners.push(map.addListener('click', event => {
        if (!active || !event.latLng) return;
        const next = { latitude: event.latLng.lat(), longitude: event.latLng.lng() };
        if (isMapPoint(next)) onSelect(next);
      }));
      setLoaded({ map, maps });
    }).catch(fail);
    return () => { active = false; clearTimeout(timer); unsubscribe(); listeners.forEach(l => l.remove()); };
  }, [onSelect, onStatus]);
  useEffect(() => {
    if (!loaded || !point) return;
    const center = { lat: point.latitude, lng: point.longitude };
    loaded.map.panTo(center); loaded.map.setZoom(16);
    const marker = new loaded.maps.Circle({
      map: loaded.map, center, radius: 16, strokeColor: '#FFFFFF', strokeWeight: 3,
      fillColor: '#0077F5', fillOpacity: 1, clickable: false,
    });
    return () => marker.setMap(null);
  }, [loaded, point]);
  useEffect(() => {
    if (!loaded) return;
    const points = [pickupPoint, destinationPoint].filter(isMapPoint);
    const markers = [pickupPoint, destinationPoint].flatMap((stop, index) => stop ? [new loaded.maps.Circle({
      map: loaded.map, center: { lat: stop.latitude, lng: stop.longitude }, radius: 20,
      strokeColor: '#FFFFFF', strokeWeight: 3, fillColor: index === 0 ? '#0077F5' : '#FF9400', fillOpacity: 1, clickable: false,
    })] : []);
    if (points.length === 2) loaded.map.fitBounds({
      north: Math.max(...points.map(p => p.latitude)), south: Math.min(...points.map(p => p.latitude)),
      east: Math.max(...points.map(p => p.longitude)), west: Math.min(...points.map(p => p.longitude)),
    }, 48);
    else if (points[0]) { loaded.map.panTo({ lat: points[0].latitude, lng: points[0].longitude }); loaded.map.setZoom(16); }
    return () => markers.forEach(marker => marker.setMap(null));
  }, [loaded, pickupPoint, destinationPoint]);
  useEffect(() => {
    if (!loaded || !route) return;
    return drawGoogleRoute(loaded.maps, loaded.map, route, onRouteStatus);
  }, [loaded, route, onRouteStatus]);
  return <div ref={container} data-ymo-map-mode="sdk" role="region" aria-label="Bản đồ Google Maps" style={{ width: '100%', height: '100%' }} />;
}
