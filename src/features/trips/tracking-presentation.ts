import type { MapPoint } from '../maps/map-model.ts';
import { directDistanceMeters, freshDriverPosition, type CustomerTripTracking } from './trip-tracking.ts';

export type TrackingStage = 'assigned' | 'arrived' | 'in-progress';
export const isTrackingStage = (status:string):status is TrackingStage => ['assigned','arrived','in-progress'].includes(status);

/** Only the current leg belongs in the tracking camera, not the entire booked journey. */
export function trackingTarget(stage:TrackingStage,tracking:CustomerTripTracking):{point:MapPoint;label:'điểm đón'|'điểm đến'} {
  return stage==='in-progress'?{point:tracking.destination,label:'điểm đến'}:{point:tracking.pickup,label:'điểm đón'};
}
export function trackingPresentation(stage:TrackingStage,tracking:CustomerTripTracking,now:number) {
  const target=trackingTarget(stage,tracking);
  const position=freshDriverPosition(tracking,now);
  const ageSeconds=position?Math.max(0,Math.floor((now-position.expiresAtLocal+Date.parse(position.expiresAt)-Date.parse(position.observedAt))/1000)):null;
  return {
    target,
    position,
    ageSeconds,
    distance:position?directDistanceMeters(position,target.point):null,
    signal:position?'fresh':tracking.driverPosition?'expired':'unavailable',
  } as const;
}
