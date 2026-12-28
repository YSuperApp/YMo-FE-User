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
  /** Pickup-only: select the map center after a user pan, with a fixed overlay pin. */
  centerPinSelection?: boolean;
  pickupPoint?: MapPoint;
  /** Only an authorized, fresh assigned-driver location; never a user-selected pin. */
  driverPoint?: MapPoint;
  destinationPoint?: MapPoint;
  /** Tracking-only camera; manual panning suspends following until the user recenters. */
  trackingFollow?: boolean;
  onTrackingInteraction?: () => void;
  route?: MapRoute;
  /** Backend-authoritative path; do not request a second provider route in SDK mode. */
  serverRoute?: boolean;
  path?: MapPoint[];
  onRouteStatus?: (status: MapRouteStatus) => void;
  onSelect: (point: MapPoint) => void;
  onStatus: (status: MapStatus) => void;
};
