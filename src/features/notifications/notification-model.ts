import type {ApiClient} from '../../services/api/client.ts';

export type CustomerNotice={id:string;tripId:string;kind:'reminder-30'|'reminder-10'|'dispatched';title:string;body:string;createdAt:string;readAt:string|null};
export type NoticePage={items:CustomerNotice[];unreadCount:number};
const guid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function decodeNotices(value:unknown):NoticePage {
  if(!value||typeof value!=='object')throw Error('INVALID_NOTIFICATIONS');
  const page=value as Record<string,unknown>;
  if(!Array.isArray(page.items)||page.items.length>50||!Number.isSafeInteger(page.unreadCount)||Number(page.unreadCount)<0)throw Error('INVALID_NOTIFICATIONS');
  const items=page.items.map((item:unknown)=>{
    if(!item||typeof item!=='object')throw Error('INVALID_NOTIFICATION');
    const n=item as Record<string,unknown>;
    if(typeof n.id!=='string'||!guid.test(n.id)||typeof n.tripId!=='string'||!guid.test(n.tripId)||
      !['reminder-30','reminder-10','dispatched'].includes(String(n.kind))||typeof n.title!=='string'||n.title.length>200||
      typeof n.body!=='string'||n.body.length>1000||typeof n.createdAt!=='string'||!Number.isFinite(Date.parse(n.createdAt))||
      n.readAt!==null&&(typeof n.readAt!=='string'||!Number.isFinite(Date.parse(n.readAt))))throw Error('INVALID_NOTIFICATION');
    return {id:n.id,tripId:n.tripId,kind:n.kind,title:n.title,body:n.body,createdAt:n.createdAt,readAt:n.readAt} as CustomerNotice;
  });
  return {items,unreadCount:Number(page.unreadCount)};
}
export type PushStatus='default'|'enabled'|'denied'|'unsupported'|'unconfigured'|'unavailable';
export type PushSetup={status:PushStatus;revoke?:()=>Promise<void>};
export type NotificationRequest=ApiClient['request'];
export async function pushConfig(request:NotificationRequest,signal:AbortSignal) {
  return request('/api/customer/notifications/push-config',{signal,decode:(value:unknown)=>{
    if(!value||typeof value!=='object')throw Error('INVALID_PUSH_CONFIG');
    const x=value as Record<string,unknown>;
    if(typeof x.expoEnabled!=='boolean'||x.webPublicKey!==null&&typeof x.webPublicKey!=='string')throw Error('INVALID_PUSH_CONFIG');
    return {expoEnabled:x.expoEnabled,webPublicKey:x.webPublicKey as string|null};
  }});
}
export async function savePushDevice(request:NotificationRequest,body:unknown,signal:AbortSignal) {
  const id=await request('/api/customer/notifications/devices',{method:'PUT',body,signal,decode:(value:unknown)=>{
    if(!value||typeof value!=='object'||!('id' in value)||typeof value.id!=='string'||!guid.test(value.id))throw Error('INVALID_DEVICE');return value.id;
  }});
  return async()=>{await request('/api/customer/notifications/devices/'+id,{method:'DELETE',timeoutMs:3000,decode:()=>undefined});};
}
