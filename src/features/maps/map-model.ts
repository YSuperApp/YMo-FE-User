export type MapPoint = { latitude: number; longitude: number };
export type MapStatus = 'loading' | 'ready' | 'error';
export type MapRoute = { origin: MapPoint | string; destination: MapPoint | string };
export type MapRouteStatus = MapStatus | 'unconfigured';
// Initial viewing area only: never an inferred pickup, driver position or route.
export const InitialMapPoint: MapPoint = { latitude: 10.7769, longitude: 106.7009 };
export function isMapPoint(value: unknown): value is MapPoint {
  if (!value || typeof value !== 'object') return false;
  const p = value as Partial<MapPoint>;
  return typeof p.latitude === 'number' && Number.isFinite(p.latitude) && Math.abs(p.latitude) <= 90 &&
    typeof p.longitude === 'number' && Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180;
}
export type MapCanvasProps = {
  point: MapPoint | null;
  /** A point picker always uses the interactive map. */
  selectionMode?: boolean;
  pickupPoint?: MapPoint;
  destinationPoint?: MapPoint;
  route?: MapRoute;
  /** Backend-authoritative path; do not request a second provider route in SDK mode. */
  serverRoute?: boolean;
  path?: MapPoint[];
  /** Report the actual visible renderer (auto may fall back to Embed). */
  onPresentationChange?: (presentation: 'sdk' | 'embed') => void;
  onRouteStatus?: (status: MapRouteStatus) => void;
  onSelect: (point: MapPoint) => void;
  onStatus: (status: MapStatus) => void;
};
