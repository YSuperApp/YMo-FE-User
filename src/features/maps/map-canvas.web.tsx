import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { MapCanvasProps } from './map-model';
import { googleMapEmbedUrl } from './google-map-embed';
import { GoogleSdkCanvas } from './map-canvas-sdk.web';

// A server-owned route must use the SDK to draw its exact polyline (including
// TWO_WHEELER). Embed directions recalculate a different driving route and labels.
export const MapSupportsPointSelection = process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_MODE === 'sdk';
export function MapCanvas(props: MapCanvasProps) {
  return props.serverRoute || props.selectionMode || MapSupportsPointSelection ? <GoogleSdkCanvas {...props} /> : <GoogleEmbedCanvas {...props} />;
}
const subscribeToClient = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;
function GoogleEmbedCanvas({ onStatus, route, onRouteStatus }: MapCanvasProps) {
  const mounted = useSyncExternalStore(subscribeToClient, clientSnapshot, serverSnapshot);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const src = googleMapEmbedUrl(process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY, route);
  const hasRoute = !!route;
  useEffect(() => {
    if (!mounted) return;
    if (!src) { onStatus('error'); onRouteStatus?.('unconfigured'); return; }
    onStatus('loading');
    if (hasRoute) onRouteStatus?.('loading');
    timer.current = setTimeout(() => { onStatus('error'); if (hasRoute) onRouteStatus?.('error'); }, 25000);
    return () => clearTimeout(timer.current);
  }, [mounted, onStatus, onRouteStatus, hasRoute, src]);
  if (!mounted) return <div aria-label="Đang tải bản đồ Google Maps" />;
  if (!src) return <div role="region" aria-label="Chưa tải được đường đi" />;
  return <iframe key={src} data-ymo-map-mode="embed" title={route ? 'Đường đi từ điểm đón đến điểm đến' : 'Bản đồ Google Maps'} src={src}
    style={{ border: 0, width: '100%', height: '100%' }} allowFullScreen
    referrerPolicy="strict-origin-when-cross-origin"
    onLoad={() => { clearTimeout(timer.current); onStatus('ready'); if (hasRoute) onRouteStatus?.('ready'); }}
    onError={() => { clearTimeout(timer.current); onStatus('error'); if (hasRoute) onRouteStatus?.('error'); }} />;
}
