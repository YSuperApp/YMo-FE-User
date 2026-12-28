export type GooglePoint = { lat: number; lng: number };
type Listener = { remove: () => void };
export type GoogleMap = {
  panTo: (point: GooglePoint) => void;
  fitBounds: (bounds: { north: number; south: number; east: number; west: number }, padding: number) => void;
  setZoom: (zoom: number) => void;
  getCenter?: () => {lat:()=>number;lng:()=>number} | undefined;
  addListener: (event: string, callback: (event: { latLng?: { lat: () => number; lng: () => number } }) => void) => Listener;
};
export type GoogleCircle = { setMap: (map: GoogleMap | null) => void };
export type GoogleDriverCircle = GoogleCircle & { setCenter: (point: GooglePoint) => void; addListener?: GoogleMap['addListener'] };
export type GoogleRoute = {
  path?: GooglePoint[];
  createPolylines: (options?: Record<string, unknown>) => GoogleCircle[];
};
export type GoogleRoutesLibrary = {
  Route: { computeRoutes: (request: { origin: GooglePoint | string; destination: GooglePoint | string;
    travelMode: 'DRIVING'; fields: string[] }) => Promise<{ routes?: GoogleRoute[] }> };
};
export type GoogleMapsLibrary = {
  Map: new (element: HTMLElement, options: Record<string, unknown>) => GoogleMap;
  Polyline: new (options: Record<string, unknown>) => GoogleCircle;
  Circle: new (options: Record<string, unknown>) => GoogleDriverCircle;
  importLibrary: (name: 'routes') => Promise<GoogleRoutesLibrary>;
};
type MapsWindow = Window & {
  google?: { maps: GoogleMapsLibrary };
  __ymoGoogleMapsReady?: () => void;
  gm_authFailure?: () => void;
};
let pending: Promise<GoogleMapsLibrary> | undefined;
let unavailable = false;
const failures = new Set<() => void>();
export function onGoogleMapsFailure(listener: () => void) {
  failures.add(listener);
  return () => { failures.delete(listener); };
}
// Singleton per browser page. No retries or automatic reloads after a failure.
export function loadGoogleMaps(key: string | undefined): Promise<GoogleMapsLibrary> {
  if (typeof window === 'undefined' || !key?.trim()) return Promise.reject(new Error('MAP_NOT_CONFIGURED'));
  if (unavailable) return Promise.reject(new Error('MAP_UNAVAILABLE'));
  if (pending) return pending;
  const target = window as MapsWindow;
  pending = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    let complete = false;
    const finish = (failed: boolean) => {
      if (complete) return;
      complete = true;
      clearTimeout(timer);
      delete target.__ymoGoogleMapsReady;
      script.onerror = null;
      if (failed || !target.google?.maps?.Map) {
        unavailable = true;
        script.remove(); reject(new Error('MAP_UNAVAILABLE'));
      } else resolve(target.google.maps);
    };
    const timer = setTimeout(() => finish(true), 20000);
    target.__ymoGoogleMapsReady = () => finish(false);
    const previousFailure = target.gm_authFailure;
    target.gm_authFailure = () => {
      unavailable = true;
      finish(true);
      for (const listener of failures) listener();
      previousFailure?.();
    };
    script.async = true;
    script.onerror = () => finish(true);
    const url = new URL('https://maps.googleapis.com/maps/api/js');
    url.searchParams.set('key', key.trim());
    url.searchParams.set('callback', '__ymoGoogleMapsReady');
    url.searchParams.set('loading', 'async');
    url.searchParams.set('v', 'quarterly');
    url.searchParams.set('language', 'vi');
    url.searchParams.set('region', 'VN');
    script.src = url.toString();
    const nonce = document.querySelector<HTMLScriptElement>('script[nonce]')?.nonce;
    if (nonce) script.nonce = nonce;
    document.head.appendChild(script);
  });
  return pending;
}
