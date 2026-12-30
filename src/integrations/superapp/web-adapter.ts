import {decodeIdentity,decodeSuperAppGrant,sameIdentity,type DevGrant} from '../../features/session/contracts.ts';
import {type SuperAppSessionAdapter, unavailableSuperAppAdapter} from './session-adapter.ts';
const ORIGIN='https://ymo-fe-user.vercel.app',BE='https://ymo-be-devt.onrender.com';
const headers={'X-YMo-Bff':'1'};
export function webD012Adapter():SuperAppSessionAdapter{
 if(typeof window==='undefined'||window.location.origin!==ORIGIN||window.location.pathname!=='/'||window.location.search!=='?superapp=resume')return unavailableSuperAppAdapter;
 let lease:DevGrant|null=null,used=false,checking=false;
 return {available:true,async acquire(signal){
  if(used)throw Error('D012 bootstrap already attempted');used=true;window.history.replaceState(null,'','/');
  const result=await fetch('/api/superapp/bootstrap',{method:'POST',headers,credentials:'same-origin',cache:'no-store',redirect:'error',signal});
  if(!result.ok)throw Error('D012 unavailable');const g=decodeSuperAppGrant(await result.json());lease=g;
  return {...g,revoke:async(revokeSignal:AbortSignal)=>{lease=null;const r=await fetch('/api/superapp/revoke',{method:'POST',headers:{...headers,'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',redirect:'error',body:JSON.stringify({lease:g.accessToken}),signal:revokeSignal});if(!r.ok)throw Error('D012 revoke unavailable');}};
 },onRevoked(listener){
  const ctl=new AbortController();const timer=setInterval(async()=>{
   const g=lease;if(ctl.signal.aborted||!g||checking)return;checking=true;
   try{const r=await fetch(BE+'/api/customer/identity',{headers:{Authorization:'Bearer '+g.accessToken},cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.any([ctl.signal,AbortSignal.timeout(8000)])});
    if(!r.ok||!sameIdentity(decodeIdentity(await r.json()),g.identity))throw Error();
   }catch{if(!ctl.signal.aborted&&lease===g)listener();}finally{checking=false;}
  },60000);
  return ()=>{clearInterval(timer);ctl.abort();};
 }};
}
