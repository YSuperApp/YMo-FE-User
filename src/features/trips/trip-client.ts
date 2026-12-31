import { decodeRating, type TripRating, type RatingInput } from './rating-model.ts';
import { decodeCancellation,type TripCancellation } from './trip-cancellation.ts';
import { decodeTracking, type CustomerTripTracking } from './trip-tracking.ts';
import type { ApiClient } from '../../services/api/client.ts';
import type { VehicleId } from '../booking/booking-model.ts';
import type { RouteRequest } from '../routes/route-model.ts';
export type BookingInput={requestId:string;quoteId:string;serviceId:VehicleId;route:RouteRequest;pickupLabel:string;destinationLabel:string;paymentMethod:'cash';scheduledPickupAt?:string};
export type AssignedDriver={name:string|null;rating:number;vehicleBrand:string|null;vehicleColor:string|null;licensePlate:string|null;hasAvatar?:boolean};
export type TripReceipt={completedAt:string;paidAt:string|null;driver:AssignedDriver|null;canRate?:boolean;rating?:TripRating|null};
export type CustomerTrip={id:string;tripCode:string;status:'scheduled'|'pending-dispatch'|'cancelled'|'searching'|'assigned'|'in-progress'|'completed'|'unmatched'|'arrived';version:number;serviceId:VehicleId;pickupLabel:string;destinationLabel:string;distanceMeters:number;durationSeconds:number;amount:number;currency:'VND';paymentMethod:'cash';paymentStatus:'pending'|'cancelled'|'paid'|'failed';createdAt:string;updatedAt:string;searchUntil?:string|null;scheduledPickupAt?:string|null;driver?:AssignedDriver|null;tracking?:CustomerTripTracking|null;receipt?:TripReceipt|null;cancellation?:TripCancellation|null};
const guid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const invalid=()=>new Error('INVALID_TRIP');
function decodeDriver(value:unknown):AssignedDriver {
  if(!value||typeof value!=='object'||Array.isArray(value))throw invalid();
  const d=value as Record<string,unknown>;
  for(const k of ['name','vehicleBrand','vehicleColor','licensePlate'])if(d[k]!==null&&(typeof d[k]!=='string'||(d[k] as string).length>200))throw invalid();
  if(typeof d.rating!=='number'||!Number.isFinite(d.rating)||d.rating<0||d.rating>5)throw invalid();
  return {name:d.name,vehicleBrand:d.vehicleBrand,vehicleColor:d.vehicleColor,licensePlate:d.licensePlate,rating:d.rating,
    ...(typeof d.hasAvatar==='boolean'?{hasAvatar:d.hasAvatar}:{})} as AssignedDriver;
}
function decodeReceipt(value:unknown,trip:CustomerTrip):TripReceipt {
  if(trip.status!=='completed'||!value||typeof value!=='object'||Array.isArray(value))throw invalid();
  const r=value as Record<string,unknown>;
  if(typeof r.completedAt!=='string'||!Number.isFinite(Date.parse(r.completedAt))||
    Date.parse(r.completedAt)<Date.parse(trip.createdAt)||
    (r.paidAt!==null&&(typeof r.paidAt!=='string'||!Number.isFinite(Date.parse(r.paidAt))||Date.parse(r.paidAt)<Date.parse(trip.createdAt)||Date.parse(r.paidAt)>Date.parse(r.completedAt)))||
    (trip.paymentStatus==='paid')!==(r.paidAt!==null))throw invalid();
  const receipt:TripReceipt={completedAt:r.completedAt,paidAt:r.paidAt as string|null,driver:r.driver===null?null:decodeDriver(r.driver)};
  // Optional rating data must never invalidate an otherwise authoritative cash receipt.
  if('canRate' in r||'rating' in r) {
    try {
      if(typeof r.canRate!=='boolean')throw invalid();
      const rating=r.rating==null?null:decodeRating(r.rating);
      if((rating||r.canRate)&&trip.paymentStatus!=='paid'||rating&&(r.canRate||Date.parse(rating.createdAt)<Date.parse(receipt.completedAt)))throw invalid();
      receipt.canRate=r.canRate;receipt.rating=rating;
    }catch{receipt.canRate=false;receipt.rating=null;}
  }
  return receipt;
}
export function decodeTrip(value:unknown):CustomerTrip{
  if(!value||typeof value!=='object'||Array.isArray(value))throw invalid();
  const x=value as Record<string,unknown>;
  for(const key of ['id','tripCode','pickupLabel','destinationLabel','createdAt','updatedAt'])if(typeof x[key]!=='string'||!(x[key] as string).trim()||(x[key] as string).length>200)throw invalid();
  if(!guid.test(x.id as string)||!['scheduled','pending-dispatch','cancelled','searching','assigned','in-progress','completed','unmatched','arrived'].includes(String(x.status))||
    !['motorbike','car4','car7'].includes(String(x.serviceId))||x.currency!=='VND'||x.paymentMethod!=='cash'||
    !['pending','cancelled','paid','failed'].includes(String(x.paymentStatus)))throw invalid();
  for(const key of ['version','distanceMeters','durationSeconds','amount'])if(!Number.isSafeInteger(x[key])||Number(x[key])<=0)throw invalid();
  if(Number(x.amount)>1e10||Number(x.distanceMeters)>1e7||!Number.isFinite(Date.parse(x.createdAt as string))||!Number.isFinite(Date.parse(x.updatedAt as string)))throw invalid();
  const result={id:x.id,tripCode:x.tripCode,status:x.status,version:x.version,serviceId:x.serviceId,pickupLabel:x.pickupLabel,destinationLabel:x.destinationLabel,distanceMeters:x.distanceMeters,durationSeconds:x.durationSeconds,amount:x.amount,currency:x.currency,paymentMethod:x.paymentMethod,paymentStatus:x.paymentStatus,createdAt:x.createdAt,updatedAt:x.updatedAt} as CustomerTrip;
  if(x.scheduledPickupAt!=null) {
    if(typeof x.scheduledPickupAt!=='string'||!Number.isFinite(Date.parse(x.scheduledPickupAt))||Date.parse(x.scheduledPickupAt)<=Date.parse(result.createdAt))throw invalid();
    result.scheduledPickupAt=x.scheduledPickupAt;
  }
  if(result.status==='scheduled'&&!result.scheduledPickupAt)throw invalid();
  if('searchUntil' in x){
    if(x.searchUntil!==null&&(typeof x.searchUntil!=='string'||!Number.isFinite(Date.parse(x.searchUntil))||x.status!=='searching'))throw invalid();
    result.searchUntil=x.searchUntil as string|null;
  }
  if('driver' in x){
    if(x.driver===null)result.driver=null;
    else{
      if(!['assigned','arrived','in-progress'].includes(String(x.status)))throw invalid();
      result.driver=decodeDriver(x.driver);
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
  if('receipt' in x){
    if(x.receipt===null)result.receipt=null;
    else{try{result.receipt=decodeReceipt(x.receipt,result);}catch{result.receipt=null;}}
  }
  if('cancellation' in x)result.cancellation=result.status==='cancelled'?decodeCancellation(x.cancellation,result.createdAt):null;
  return result;
}
export function decodeActive(value:unknown):CustomerTrip|null{
  if(!value||typeof value!=='object'||!('trip' in value))throw invalid();
  if(value.trip===null)return null;
  const trip=decodeTrip(value.trip);
  if(!['scheduled','pending-dispatch','searching','assigned','arrived','in-progress'].includes(trip.status))throw invalid();
  return trip;
}
export function decodeLatestCompleted(value:unknown):CustomerTrip|null{
  if(!value||typeof value!=='object'||!('trip' in value))throw invalid();
  if(value.trip===null)return null;
  const trip=decodeTrip(value.trip);
  if(trip.status!=='completed')throw invalid();
  return trip;
}
/** Validate path inputs and bind the decoded response to the requested trip. Server ownership is still authoritative. */
function tripPath(id:string){
  if(typeof id!=='string'||!guid.test(id))throw invalid();
  return '/api/customer/trips/'+id;
}
function decodeRequestedTrip(value:unknown,id:string){
  const trip=decodeTrip(value);
  if(trip.id.toLowerCase()!==id.toLowerCase())throw invalid();
  return trip;
}
export function createTripClient(request:ApiClient['request']){
  return {
    latestCompleted:(signal?:AbortSignal)=>request('/api/customer/trips/latest-completed',{signal,decode:decodeLatestCompleted}),
    active:(signal?:AbortSignal)=>request('/api/customer/trips/active',{signal,decode:decodeActive}),
    create:(input:BookingInput,signal?:AbortSignal)=>request('/api/customer/trips',{method:'POST',body:input,signal,decode:decodeTrip}),
    cancel:(id:string,signal?:AbortSignal)=>request(tripPath(id)+'/cancel',{method:'POST',signal,decode:value=>decodeRequestedTrip(value,id)}),
    detail:(id:string,signal?:AbortSignal)=>request(tripPath(id),{signal,decode:value=>decodeRequestedTrip(value,id)}),
    rate:(id:string,input:RatingInput,signal?:AbortSignal)=>request(tripPath(id)+'/rating',{method:'POST',body:input,signal,decode:decodeRating}),
  };
}
