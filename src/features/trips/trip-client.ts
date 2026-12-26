import { decodeTracking, type CustomerTripTracking } from './trip-tracking.ts';
import type { ApiClient } from '../../services/api/client.ts';
import type { VehicleId } from '../booking/booking-model.ts';
import type { RouteRequest } from '../routes/route-model.ts';
export type BookingInput={requestId:string;quoteId:string;serviceId:VehicleId;route:RouteRequest;pickupLabel:string;destinationLabel:string;paymentMethod:'cash'};
export type AssignedDriver={name:string|null;rating:number;vehicleBrand:string|null;vehicleColor:string|null;licensePlate:string|null};
export type CustomerTrip={id:string;tripCode:string;status:'pending-dispatch'|'cancelled'|'searching'|'assigned'|'in-progress'|'completed'|'unmatched'|'arrived';version:number;serviceId:VehicleId;pickupLabel:string;destinationLabel:string;distanceMeters:number;durationSeconds:number;amount:number;currency:'VND';paymentMethod:'cash';paymentStatus:'pending'|'cancelled'|'paid'|'failed';createdAt:string;updatedAt:string;searchUntil?:string|null;driver?:AssignedDriver|null;tracking?:CustomerTripTracking|null};
const guid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const invalid=()=>new Error('INVALID_TRIP');
export function decodeTrip(value:unknown):CustomerTrip{
  if(!value||typeof value!=='object'||Array.isArray(value))throw invalid();
  const x=value as Record<string,unknown>;
  for(const key of ['id','tripCode','pickupLabel','destinationLabel','createdAt','updatedAt'])if(typeof x[key]!=='string'||!(x[key] as string).trim()||(x[key] as string).length>200)throw invalid();
  if(!guid.test(x.id as string)||!['pending-dispatch','cancelled','searching','assigned','in-progress','completed','unmatched','arrived'].includes(String(x.status))||
    !['motorbike','car4','car7'].includes(String(x.serviceId))||x.currency!=='VND'||x.paymentMethod!=='cash'||
    !['pending','cancelled','paid','failed'].includes(String(x.paymentStatus)))throw invalid();
  for(const key of ['version','distanceMeters','durationSeconds','amount'])if(!Number.isSafeInteger(x[key])||Number(x[key])<=0)throw invalid();
  if(Number(x.amount)>1e10||Number(x.distanceMeters)>1e7||!Number.isFinite(Date.parse(x.createdAt as string))||!Number.isFinite(Date.parse(x.updatedAt as string)))throw invalid();
  const result={id:x.id,tripCode:x.tripCode,status:x.status,version:x.version,serviceId:x.serviceId,pickupLabel:x.pickupLabel,destinationLabel:x.destinationLabel,distanceMeters:x.distanceMeters,durationSeconds:x.durationSeconds,amount:x.amount,currency:x.currency,paymentMethod:x.paymentMethod,paymentStatus:x.paymentStatus,createdAt:x.createdAt,updatedAt:x.updatedAt} as CustomerTrip;
  if('searchUntil' in x){
    if(x.searchUntil!==null&&(typeof x.searchUntil!=='string'||!Number.isFinite(Date.parse(x.searchUntil))||x.status!=='searching'))throw invalid();
    result.searchUntil=x.searchUntil as string|null;
  }
  if('driver' in x){
    if(x.driver===null)result.driver=null;
    else{
      if(!['assigned','arrived','in-progress'].includes(String(x.status))||!x.driver||typeof x.driver!=='object'||Array.isArray(x.driver))throw invalid();
      const d=x.driver as Record<string,unknown>;
      for(const k of ['name','vehicleBrand','vehicleColor','licensePlate'])if(d[k]!==null&&(typeof d[k]!=='string'||(d[k] as string).length>200))throw invalid();
      if(typeof d.rating!=='number'||!Number.isFinite(d.rating)||d.rating<0||d.rating>5)throw invalid();
      result.driver={name:d.name,vehicleBrand:d.vehicleBrand,vehicleColor:d.vehicleColor,licensePlate:d.licensePlate,rating:d.rating} as AssignedDriver;
    }
  }
  if('tracking' in x){
    if(x.tracking===null)result.tracking=null;
    else{
      if(!['assigned','arrived','in-progress'].includes(String(x.status)))throw invalid();
      // A bad optional tracking payload must not replace the authoritative trip state.
      try{result.tracking=decodeTracking(x.tracking);}catch{result.tracking=null;}
    }
  }
  return result;
}
export function decodeActive(value:unknown):CustomerTrip|null{
  if(!value||typeof value!=='object'||!('trip' in value))throw invalid();
  if(value.trip===null)return null;
  const trip=decodeTrip(value.trip);
  if(!['pending-dispatch','searching','assigned','arrived','in-progress'].includes(trip.status))throw invalid();
  return trip;
}
export function createTripClient(request:ApiClient['request']){
  return {
    active:(signal?:AbortSignal)=>request('/api/customer/trips/active',{signal,decode:decodeActive}),
    create:(input:BookingInput,signal?:AbortSignal)=>request('/api/customer/trips',{method:'POST',body:input,signal,decode:decodeTrip}),
    cancel:(id:string,signal?:AbortSignal)=>request('/api/customer/trips/'+id+'/cancel',{method:'POST',signal,decode:decodeTrip}),
    detail:(id:string,signal?:AbortSignal)=>request('/api/customer/trips/'+id,{signal,decode:decodeTrip}),
  };
}
