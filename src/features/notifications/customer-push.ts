import {pushConfig,savePushDevice,type NotificationRequest,type PushSetup} from './notification-model';

export async function enableCustomerPush(request:NotificationRequest,prompt:boolean,signal:AbortSignal):Promise<PushSetup> {
  if(typeof window==='undefined'||!window.isSecureContext||!('Notification' in window)||!('serviceWorker' in navigator)||!('PushManager' in window))return {status:'unsupported'};
  const permission=prompt?await Notification.requestPermission():Notification.permission;
  if(permission!=='granted')return {status:permission==='denied'?'denied':'default'};
  const config=await pushConfig(request,signal);
  if(!config.webPublicKey)return {status:'unconfigured'};
  if(signal.aborted)return {status:'unavailable'};
  await navigator.serviceWorker.register('/customer-push-sw.js',{scope:'/'});
  const registration=await navigator.serviceWorker.ready;
  const key=config.webPublicKey.replace(/-/g,'+').replace(/_/g,'/');
  const applicationServerKey=Uint8Array.from(atob(key.padEnd(Math.ceil(key.length/4)*4,'=')),c=>c.charCodeAt(0));
  const subscription=await registration.pushManager.getSubscription()??await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey});
  const json=subscription.toJSON();
  const revoke=await savePushDevice(request,{kind:'web',endpoint:json.endpoint,p256dh:json.keys?.p256dh,auth:json.keys?.auth},signal);
  if(signal.aborted){await revoke().catch(()=>{});return {status:'unavailable'};}
  return {status:'enabled',revoke:async()=>{await revoke();await subscription.unsubscribe();
    const notices=await registration.getNotifications();notices.forEach(notice=>notice.close());}};
}

export async function listenCustomerPush(_received:()=>void,_tapped:()=>void,_signal:AbortSignal):Promise<()=>void> {return ()=>{};}
