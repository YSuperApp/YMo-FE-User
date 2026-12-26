import { journeyMapRoute, type JourneyDraft } from '../booking/booking-model.ts';
import { isMapPoint, type MapPoint } from '../maps/map-model.ts';

export type RouteMode = 'DRIVE' | 'TWO_WHEELER';
export type RouteWaypoint = MapPoint | { address: string };
export type RouteRequest = { origin: RouteWaypoint; destination: RouteWaypoint; travelMode: RouteMode };
export type JourneyRoute = { travelMode: RouteMode; distanceMeters: number; durationSeconds: number; path: MapPoint[] };

export function routeRequest(draft: JourneyDraft | null): RouteRequest | null {
  const route = journeyMapRoute(draft);
  if (!draft || !route) return null;
  return {origin:route.origin, destination:route.destination, travelMode:draft.vehicleId === 'motorbike' ? 'TWO_WHEELER' : 'DRIVE'};
}

/** Decode the provider's bounded precision-5 geometry, never synthesize a straight-line road route. */
export function decodePolyline(encoded: string): MapPoint[] {
  if (typeof encoded !== 'string' || encoded.length < 4 || encoded.length > 100000) throw new Error('INVALID_ROUTE_PATH');
  let index = 0, latitude = 0, longitude = 0;
  const read = () => {
    let value = 0, shift = 0;
    while (index < encoded.length && shift <= 30) {
      const next = encoded.charCodeAt(index++) - 63;
      if (next < 0 || next > 63) break;
      value += (next & 31) * 2 ** shift;
      if (next < 32) return value % 2 === 1 ? -(Math.floor(value / 2) + 1) : value / 2;
      shift += 5;
    }
    throw new Error('INVALID_ROUTE_PATH');
  };
  const path: MapPoint[] = [];
  while (index < encoded.length) {
    latitude += read(); longitude += read();
    const point = {latitude:latitude / 100000, longitude:longitude / 100000};
    if (!isMapPoint(point) || path.length >= 20000) throw new Error('INVALID_ROUTE_PATH');
    path.push(point);
  }
  if (path.length < 2) throw new Error('INVALID_ROUTE_PATH');
  return path;
}
export function decodeRoute(value: unknown, mode: RouteMode): JourneyRoute | null {
  if (!value || typeof value !== 'object' || !('route' in value)) throw new Error('INVALID_ROUTE');
  if (value.route === null) return null;
  const result = value.route as Partial<{travelMode:unknown; distanceMeters:number; durationSeconds:number; encodedPolyline:string}>;
  if (!result || result.travelMode !== mode || !Number.isInteger(result.distanceMeters) || result.distanceMeters! <= 0 || result.distanceMeters! > 10000000 ||
      !Number.isInteger(result.durationSeconds) || result.durationSeconds! <= 0 || result.durationSeconds! > 604800 || typeof result.encodedPolyline !== 'string')
    throw new Error('INVALID_ROUTE');
  return {travelMode:mode, distanceMeters:result.distanceMeters!, durationSeconds:result.durationSeconds!, path:decodePolyline(result.encodedPolyline)};
}
export const formatRouteDistance = (meters: number) => meters < 1000 ? meters + ' m' :
  new Intl.NumberFormat('vi-VN', {maximumFractionDigits:1}).format(meters/1000) + ' km';
export const formatRouteDuration = (seconds: number) => {
  const minutes = Math.ceil(seconds/60);
  return minutes < 60 ? minutes + ' phút' : Math.floor(minutes/60) + ' giờ' + (minutes%60 ? ' ' + minutes%60 + ' phút' : '');
};

/** The route geometry must begin/end near the exact confirmed coordinates.
 * Allow road snapping up to 1 km (large campuses etc.) but reject cross-city
 * mismatches. A generous distance/geometry sanity check catches unit errors
 * without imposing a maximum trip length or estimating a fare. */
function pointDistanceMeters(a: MapPoint, b: MapPoint): number {
  const rad = Math.PI / 180;
  const dLat = (b.latitude-a.latitude)*rad, dLng = (b.longitude-a.longitude)*rad;
  const h = Math.sin(dLat/2)**2 + Math.cos(a.latitude*rad)*Math.cos(b.latitude*rad)*Math.sin(dLng/2)**2;
  return 6371000*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))));
}
export function routeMatchesConfirmedStops(route: JourneyRoute, request: RouteRequest): boolean {
  if (!isMapPoint(request.origin) || !isMapPoint(request.destination) || route.path.length < 2) return false;
  const first=route.path[0],last=route.path[route.path.length-1];
  if (pointDistanceMeters(request.origin,first)>1000 || pointDistanceMeters(request.destination,last)>1000) return false;
  let pathLength=0;
  for(let i=1;i<route.path.length;i++)pathLength+=pointDistanceMeters(route.path[i-1],route.path[i]);
  return route.distanceMeters <= Math.max(5000,pathLength*4+3000)
    && route.distanceMeters+1000 >= pointDistanceMeters(first,last);
}
