import type {ApiClient} from '../../services/api/client.ts';

export function decodeDriverAvatar(value:unknown):string{
  const uri=value&&typeof value==='object'&&!Array.isArray(value)?(value as {uri?:unknown}).uri:null;
  if(typeof uri!=='string'||uri.length>14_000_000)throw new Error('INVALID_DRIVER_AVATAR');
  if(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(uri))return uri;
  if(uri.length<=2048&&!/[\u0000-\u0020\u007f]/.test(uri)){
    try{const url=new URL(uri);if(url.protocol==='https:'&&!url.username&&!url.password)return uri;}catch{}
  }
  throw new Error('INVALID_DRIVER_AVATAR');
}
export function readDriverAvatar(request:ApiClient['request'],tripId:string,signal:AbortSignal){
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tripId))throw new Error('INVALID_TRIP');
  return request('/api/customer/trips/'+tripId+'/driver-avatar',{decode:decodeDriverAvatar,signal,timeoutMs:30000});
}
