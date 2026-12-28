import { validateJourney, VehicleOptions, type JourneyDraft, type VehicleId } from '../booking/booking-model.ts';
import { isMapPoint, type MapPoint } from '../maps/map-model.ts';
import { decodeTrip, type CustomerTrip } from '../trips/trip-client.ts';
import { historyDayKey } from './history-calendar.ts';

export const HISTORY_LIMIT=20;
const idPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cursorPattern=/^[0-9]{1,19}:[0-9a-f]{32}$/i;
export const validHistoryId=(id:string)=>idPattern.test(id);
const terminal=['completed','cancelled','unmatched'] as const;
export type HistoryStatus=typeof terminal[number];
export const historyStatusLabel:Record<HistoryStatus,string>={completed:'Hoàn thành',cancelled:'Đã hủy',unmatched:'Không tìm được tài xế'};
export type HistoryFilter={status:'all'|'completed'|'cancelled';date:string|null};
export type HistoryItem=Pick<CustomerTrip,'id'|'tripCode'|'serviceId'|'pickupLabel'|'destinationLabel'|'amount'|'currency'|'paymentStatus'|'createdAt'>&{status:HistoryStatus;distanceMeters?:number|null;paymentMethod?:'cash'|null};
export type HistoryPage={items:HistoryItem[];nextCursor:string|null};
export type HistoryDetail={trip:CustomerTrip;rebook:{pickup:MapPoint;destination:MapPoint}|null};
const invalid=()=>new Error('INVALID_HISTORY');
const record=(v:unknown):Record<string,unknown>=>{
  if(!v||typeof v!=='object'||Array.isArray(v))throw invalid();
  return v as Record<string,unknown>;
};
const validText=(v:unknown)=>typeof v==='string'&&v.length<=200&&!!v.trim()&&!/[\u0000-\u001f\u007f]/.test(v);
function decodeItem(value:unknown):HistoryItem{
  const x=record(value);
  if(!validText(x.id)||!validHistoryId(String(x.id))||!['tripCode','pickupLabel','destinationLabel'].every(k=>validText(x[k]))||
    !terminal.includes(x.status as HistoryStatus)||!VehicleOptions.some(v=>v.id===x.serviceId)||x.currency!=='VND'||
    !['pending','paid','failed','cancelled'].includes(String(x.paymentStatus))||!Number.isSafeInteger(x.amount)||Number(x.amount)<=0||Number(x.amount)>1e10||
    typeof x.createdAt!=='string'||!Number.isFinite(Date.parse(x.createdAt))||
    ('distanceMeters'in x&&x.distanceMeters!==null&&(!Number.isSafeInteger(x.distanceMeters)||Number(x.distanceMeters)<0||Number(x.distanceMeters)>1e7))||
    ('paymentMethod'in x&&x.paymentMethod!==null&&x.paymentMethod!=='cash'))throw invalid();
  return {id:x.id as string,tripCode:x.tripCode as string,status:x.status as HistoryStatus,serviceId:x.serviceId as VehicleId,pickupLabel:x.pickupLabel as string,
    destinationLabel:x.destinationLabel as string,amount:x.amount as number,currency:'VND',paymentStatus:x.paymentStatus as HistoryItem['paymentStatus'],createdAt:x.createdAt,
    ...('distanceMeters'in x?{distanceMeters:x.distanceMeters as number|null}:{}),...('paymentMethod'in x?{paymentMethod:x.paymentMethod as 'cash'|null}:{})};
}
export function decodeHistoryPage(value:unknown):HistoryPage{
  const x=record(value);
  if(!Array.isArray(x.items)||x.items.length>HISTORY_LIMIT||!(x.nextCursor===null||
    typeof x.nextCursor==='string'&&cursorPattern.test(x.nextCursor)&&x.items.length===HISTORY_LIMIT))throw invalid();
  const items=x.items.map(decodeItem);
  if(new Set(items.map(t=>t.id)).size!==items.length)throw invalid();
  return {items,nextCursor:x.nextCursor as string|null};
}
export function decodeHistoryDetail(value:unknown,id:string):HistoryDetail{
  const x=record(value);
  const trip=decodeTrip(x.trip);
  if(trip.id!==id||!terminal.includes(trip.status as HistoryStatus)||!validText(trip.pickupLabel)||!validText(trip.destinationLabel))throw invalid();
  if(x.rebook===null)return {trip,rebook:null};
  const stops=record(x.rebook);
  if(!isMapPoint(stops.pickup)||!isMapPoint(stops.destination))throw invalid();
  const pickup={latitude:stops.pickup.latitude,longitude:stops.pickup.longitude},destination={latitude:stops.destination.latitude,longitude:stops.destination.longitude};
  if(pickup.latitude===destination.latitude&&pickup.longitude===destination.longitude)throw invalid();
  return {trip,rebook:{pickup,destination}};
}
/** No old quote, payment, assignment, amount, or token is copied into a new booking draft. */
export function historyRebookDraft(detail:HistoryDetail):JourneyDraft|null{
  if(!detail.rebook)return null;
  const {trip,rebook}=detail;
  const pickup=trip.pickupLabel.trim(),destination=trip.destinationLabel.trim();
  const draft:JourneyDraft={pickup,destination,vehicleId:trip.serviceId,isExample:false,
    pickupPlace:{...rebook.pickup,label:pickup,placeId:null,address:null,source:'map'},
    destinationPlace:{...rebook.destination,label:destination,placeId:null,address:null,source:'map'}};
  return validateJourney(pickup,destination,draft.pickupPlace,draft.destinationPlace)?null:draft;
}
export const appendHistory=(previous:HistoryItem[],incoming:HistoryItem[])=>{
  const seen=new Set(previous.map(t=>t.id));
  return [...previous,...incoming.filter(t=>!seen.has(t.id))];
};
export const historyDate=(iso:string)=>new Date(iso).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'medium',timeStyle:'short'});
export const historyTime=(iso:string)=>new Date(iso).toLocaleTimeString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function groupHistoryByDay(items:HistoryItem[]){
  const groups=new Map<string,{key:string;date:string;items:HistoryItem[]}>();
  for(const item of items){
    const key=historyDayKey(item.createdAt),date=key.split('-').reverse().join('/');
    const group=groups.get(key);
    if(group)group.items.push(item);else groups.set(key,{key,date,items:[item]});
  }
  return [...groups.values()];
}
