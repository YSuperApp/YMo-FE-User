import { isMapPoint, type MapPoint } from '../maps/map-model.ts';

export type TrackedDriverPosition=MapPoint & { observedAt:string; expiresAt:string; expiresAtLocal:number };
export type CustomerTripTracking={ pickup:MapPoint; destination:MapPoint; snapshotAt:string; driverPosition:TrackedDriverPosition|null };
const invalid=()=>new Error('INVALID_TRIP_TRACKING');
function point(value:unknown):MapPoint {
  if(!isMapPoint(value))throw invalid();
  return {latitude:value.latitude,longitude:value.longitude};
}
function date(value:unknown):number {
  return typeof value==='string'?Date.parse(value):NaN;
}
export function decodeTracking(value:unknown, receivedAt=Date.now()):CustomerTripTracking {
  if(!value||typeof value!=='object'||Array.isArray(value))throw invalid();
  const t=value as Record<string,unknown>;
  const snapshot=date(t.snapshotAt);
  if(!Number.isFinite(snapshot))throw invalid();
  const pickup=point(t.pickup),destination=point(t.destination);
  let driverPosition:TrackedDriverPosition|null=null;
  if(t.driverPosition!==null) {
    const coordinates=point(t.driverPosition);
    const p=t.driverPosition as Record<string,unknown>;
    const observed=date(p.observedAt),expires=date(p.expiresAt);
    if(!Number.isFinite(observed)||!Number.isFinite(expires)||expires<observed||observed>snapshot+5000||expires-snapshot>60000)throw invalid();
    // Map server-relative short freshness onto the device clock; never keep an already-expired marker.
    const validFor=Math.min(60000,expires-snapshot);
    if(validFor>0)driverPosition={...coordinates,observedAt:p.observedAt as string,expiresAt:p.expiresAt as string,expiresAtLocal:receivedAt+validFor};
  }
  return {pickup,destination,snapshotAt:t.snapshotAt as string,driverPosition};
}
export const freshDriverPosition=(tracking:CustomerTripTracking, now:number)=>
  tracking.driverPosition&&tracking.driverPosition.expiresAtLocal>now?tracking.driverPosition:null;

// A straight-line distance, not a provider route, traffic estimate, or billed distance.
export function directDistanceMeters(a:MapPoint,b:MapPoint):number {
  const rad=Math.PI/180,dLat=(b.latitude-a.latitude)*rad,dLng=(b.longitude-a.longitude)*rad;
  const v=Math.sin(dLat/2)**2+Math.cos(a.latitude*rad)*Math.cos(b.latitude*rad)*Math.sin(dLng/2)**2;
  return 6371000*2*Math.atan2(Math.sqrt(Math.min(1,v)),Math.sqrt(Math.max(0,1-v)));
}
