import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { MapCanvasProps } from './map-model';
import { GoogleMapEmbedUrl } from './google-map-embed';
import { GoogleSdkCanvas } from './map-canvas-sdk.web';

// Embed gives Web a real Google map view; API point selection stays in SDK mode.
export const MapSupportsPointSelection = process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_MODE === 'sdk';
export function MapCanvas(props: MapCanvasProps) {
  return MapSupportsPointSelection ? <GoogleSdkCanvas {...props} /> : <GoogleEmbedCanvas onStatus={props.onStatus} />;
}
const subscribeToClient = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;
function GoogleEmbedCanvas({ onStatus }: Pick<MapCanvasProps, 'onStatus'>) {
  const mounted = useSyncExternalStore(subscribeToClient, clientSnapshot, serverSnapshot);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (!mounted) return;
    onStatus('loading');
    timer.current = setTimeout(() => onStatus('error'), 25000);
    return () => clearTimeout(timer.current);
  }, [mounted, onStatus]);
  if (!mounted) return <div aria-label="Đang tải bản đồ Google Maps" />;
  return <iframe data-ymo-map-mode="embed" title="Bản đồ Google Maps" src={GoogleMapEmbedUrl}
    style={{ border: 0, width: '100%', height: '100%' }} allowFullScreen
    referrerPolicy="no-referrer-when-downgrade"
    onLoad={() => { clearTimeout(timer.current); onStatus('ready'); }}
    onError={() => { clearTimeout(timer.current); onStatus('error'); }} />;
}
