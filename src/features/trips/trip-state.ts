import type { CustomerTrip } from './trip-client.ts';
export const canCancelTrip=(trip:CustomerTrip)=>['scheduled','pending-dispatch','searching','assigned','arrived'].includes(trip.status);
export const isPollingTrip=(trip:CustomerTrip)=>['scheduled','searching','assigned','arrived','in-progress'].includes(trip.status);
export const canStartNewTrip=(trip:CustomerTrip)=>['unmatched','completed'].includes(trip.status);
export function mergeTrip(current:CustomerTrip|null,incoming:CustomerTrip):CustomerTrip{
  if(current&&(current.id!==incoming.id||current.version>incoming.version))return current;
  // Replaying the same snapshot must not restart the GPS freshness timer.
  if(current&&current.version===incoming.version&&current.tracking&&incoming.tracking&&
    Date.parse(current.tracking.snapshotAt)>=Date.parse(incoming.tracking.snapshotAt))
    return {...incoming,tracking:current.tracking};
  return incoming;
}
