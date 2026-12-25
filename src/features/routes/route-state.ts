import type { VehicleId } from '../booking/booking-model.ts';
import type { FareQuote, FareStatus } from '../quotes/quote-model.ts';
import type { JourneyRoute } from './route-model.ts';

export type RouteState =
  | { kind:'idle'|'loading'|'no-route'|'limited'|'unavailable' }
  | { kind:'ready'; route:JourneyRoute; quotes:FareQuote[]; fareStatus:FareStatus; minimumBillableDistanceMeters?:number };

export type VehicleFare =
  | { status:'available'; quote:FareQuote }
  | { status:'loading'|'unavailable'|'expired' };
export type VehicleFares = Record<VehicleId, VehicleFare>;

function fareFor(state:RouteState, serviceId:VehicleId):VehicleFare {
  if (state.kind === 'loading') return {status:'loading'};
  if (state.kind !== 'ready') return {status:'unavailable'};
  // Never present a fare from the wrong travel mode, even if a malformed state reaches this layer.
  if (state.route.travelMode !== (serviceId === 'motorbike' ? 'TWO_WHEELER' : 'DRIVE')) return {status:'unavailable'};
  const quote = state.quotes.find(item => item.serviceId === serviceId);
  if (quote) return {status:'available', quote};
  return {status:state.fareStatus === 'expired' || state.fareStatus === 'available' ? 'expired' : 'unavailable'};
}

/** Car4 and Car7 use the same DRIVE response but preserve their own server-issued fare/token. */
export function vehicleFares(bike:RouteState, car:RouteState):VehicleFares {
  return {motorbike:fareFor(bike,'motorbike'), car4:fareFor(car,'car4'), car7:fareFor(car,'car7')};
}
