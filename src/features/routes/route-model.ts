import { journeyMapRoute, validateJourney, type JourneyDraft } from '../booking/booking-model.ts';
import { isMapPoint, type MapPoint } from '../maps/map-model.ts';

export type RouteMode = 'DRIVE' | 'TWO_WHEELER';
export type RouteWaypoint = MapPoint | { address: string };
export type RouteRequest = { origin: RouteWaypoint; destination: RouteWaypoint; travelMode: RouteMode };
export type JourneyRoute = { travelMode: RouteMode; distanceMeters: number; durationSeconds: number; path: MapPoint[] };

export function routeRequest(draft: JourneyDraft | null): RouteRequest | null {
  if (!draft || validateJourney(draft.pickup, draft.destination, draft.pickupPlace, draft.destinationPlace)) return null;
  const route = journeyMapRoute(draft);
  if (!route) return null;
  const waypoint = (item: string | MapPoint): RouteWaypoint => typeof item === 'string' ? {address:item} :
    {latitude:item.latitude, longitude:item.longitude};
  return {origin:waypoint(route.origin), destination:waypoint(route.destination), travelMode:draft.vehicleId === 'motorbike' ? 'TWO_WHEELER' : 'DRIVE'};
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
