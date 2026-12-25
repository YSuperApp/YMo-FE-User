import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { MapCanvasProps } from './map-model';
import { googleMapEmbedUrl } from './google-map-embed';
import { GoogleSdkCanvas } from './map-canvas-sdk.web';

import { resolveWebMapConfig, webMapPresentation } from './web-map-config';

const config = resolveWebMapConfig({
  mode:process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_MODE,
  interactiveKey:process.env.EXPO_PUBLIC_GOOGLE_MAPS_INTERACTIVE_API_KEY,
  embedKey:process.env.EXPO_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY,
  legacyKey:process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY,
});
export const MapSupportsPointSelection = config.mode !== 'embed';

export function MapCanvas(props: MapCanvasProps) {
  const [sdkFailed,setSdkFailed] = useState(!config.interactiveKey);
  const selection = !!props.selectionMode;
  const presentation = webMapPresentation(config.mode,selection,sdkFailed);
  const {onStatus,onPresentationChange} = props;
  const reportSdkStatus = useCallback((status: Parameters<typeof onStatus>[0]) => {
    if (status === 'error' && config.mode === 'auto' && !selection) {
      setSdkFailed(true);
      onStatus('loading');
    } else onStatus(status);
  },[selection,onStatus]);
  useEffect(()=>{onPresentationChange?.(presentation);},[onPresentationChange,presentation]);
  if (presentation === 'sdk') return <GoogleSdkCanvas {...props} apiKey={config.interactiveKey} onStatus={reportSdkStatus}/>;
  return <GoogleEmbedCanvas {...props}/>;
}
const subscribeToClient = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;
function GoogleEmbedCanvas({ onStatus, route, onRouteStatus }: MapCanvasProps) {
  const mounted = useSyncExternalStore(subscribeToClient, clientSnapshot, serverSnapshot);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const src = googleMapEmbedUrl(config.embedKey, route);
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
