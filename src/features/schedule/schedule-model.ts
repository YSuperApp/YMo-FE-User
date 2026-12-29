import type {ApiClient} from '../../services/api/client.ts';
import type {VehicleId} from '../booking/booking-model.ts';

export type ScheduleFilter='upcoming'|'cancelled';
export type ScheduleStatus='scheduled'|'searching'|'assigned'|'arrived'|'in-progress'|'cancelled';
export type ScheduleItem={id:string;tripCode:string;status:ScheduleStatus;serviceId:VehicleId;pickupLabel:string;destinationLabel:string;amount:number;currency:'VND';distanceMeters:number;scheduledPickupAt:string;createdAt:string};
export type SchedulePage={items:ScheduleItem[];nextCursor:string|null;upcomingCount:number;cancelledCount:number};
const guid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const upcoming=['scheduled','searching','assigned','arrived','in-progress'];
const invalid=()=>new Error('INVALID_SCHEDULE_PAGE');
export const scheduleStatusText:Record<ScheduleStatus,string>={scheduled:'Đã đặt lịch',searching:'Đang tìm tài xế',assigned:'Đã có tài xế',arrived:'Đã đến đón','in-progress':'Đang di chuyển',cancelled:'Đã hủy'};
export const scheduleVehicleText:Record<VehicleId,string>={motorbike:'YMo Bike',car4:'YMo Car (Ô tô 4 chỗ)',car7:'YMo Car (Ô tô 7 chỗ)'};

export function decodeSchedulePage(value:unknown,filter:ScheduleFilter):SchedulePage {
  if(!value||typeof value!=='object')throw invalid();
  const page=value as Record<string,unknown>;
  if(!Array.isArray(page.items)||page.items.length>50||!Number.isSafeInteger(page.upcomingCount)||Number(page.upcomingCount)<0||
    !Number.isSafeInteger(page.cancelledCount)||Number(page.cancelledCount)<0||page.nextCursor!==null&&(typeof page.nextCursor!=='string'||!/^\d{1,19}:[a-f0-9]{32}$/i.test(page.nextCursor)))throw invalid();
  const seen=new Set<string>();
  const items=page.items.map((value:unknown)=>{
    if(!value||typeof value!=='object')throw invalid();
    const x=value as Record<string,unknown>;
    for(const key of ['id','tripCode','pickupLabel','destinationLabel','scheduledPickupAt','createdAt'])if(typeof x[key]!=='string'||!(x[key] as string).trim()||(x[key] as string).length>200)throw invalid();
    if(!guid.test(String(x.id))||seen.has(String(x.id))||!['motorbike','car4','car7'].includes(String(x.serviceId))||x.currency!=='VND'||
      (filter==='cancelled'?x.status!=='cancelled':!upcoming.includes(String(x.status)))||!Number.isSafeInteger(x.amount)||Number(x.amount)<=0||Number(x.amount)>1e10||
      !Number.isSafeInteger(x.distanceMeters)||Number(x.distanceMeters)<=0||Number(x.distanceMeters)>1e7||
      !Number.isFinite(Date.parse(String(x.createdAt)))||!Number.isFinite(Date.parse(String(x.scheduledPickupAt)))||Date.parse(String(x.scheduledPickupAt))<=Date.parse(String(x.createdAt)))throw invalid();
    seen.add(String(x.id));
    return {id:x.id,tripCode:x.tripCode,status:x.status,serviceId:x.serviceId,pickupLabel:x.pickupLabel,destinationLabel:x.destinationLabel,
      amount:x.amount,currency:x.currency,distanceMeters:x.distanceMeters,scheduledPickupAt:x.scheduledPickupAt,createdAt:x.createdAt} as ScheduleItem;
  });
  if(!items.length&&page.nextCursor!==null)throw invalid();
  return {items,nextCursor:page.nextCursor as string|null,upcomingCount:Number(page.upcomingCount),cancelledCount:Number(page.cancelledCount)};
}
export function createScheduleClient(request:ApiClient['request']) {
  return {page:(status:ScheduleFilter,cursor:string|null,signal?:AbortSignal)=>{
    if(status!=='upcoming'&&status!=='cancelled')throw invalid();
    const query=new URLSearchParams({status,limit:'20'});if(cursor)query.set('cursor',cursor);
    return request('/api/customer/trips/schedules?'+query,{signal,decode:value=>decodeSchedulePage(value,status)});
  }};
}
