import type { HubConnection } from '@microsoft/signalr';
const guid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type TripChanged={tripId:string;version:number};
export function decodeTripChanged(value:unknown):TripChanged|null {
  if(!value||typeof value!=='object')return null;
  const event=value as Record<string,unknown>;
  return typeof event.tripId==='string'&&guid.test(event.tripId)&&Number.isSafeInteger(event.version)&&Number(event.version)>0?
    {tripId:event.tripId,version:Number(event.version)}:null;
}

/** One owner-scoped subscription, transport constrained to authenticated HTTP long polling.
 * Never send an access token in a URL. REST polling remains available if start/reconnect fails.
 */
export function connectTripFeed(origin:string,tripId:string,accessToken:()=>string,signal:AbortSignal,onInvalidate:()=>void):()=>void {
  let disposed=false,connection:HubConnection|undefined;
  let retry:ReturnType<typeof setTimeout>|undefined;
  let failures=0;
  const stop=()=>{
    if(disposed)return;disposed=true;clearTimeout(retry);signal.removeEventListener('abort',stop);
    if(connection)void connection.stop().catch(()=>{});
  };
  const alive=()=>!disposed&&!signal.aborted;
  const schedule=()=>{
    if(!alive()||failures>=3)return;
    clearTimeout(retry);retry=setTimeout(()=>void start(),20000);
  };
  async function subscribe(){
    if(!alive()||!connection)return;
    await connection.invoke('SubscribeTrip',tripId);
    if(alive())onInvalidate(); // snapshot after joining closes the connect/reconnect race
  }
  async function start(){
    if(!alive())return;
    try{
      const {HubConnectionBuilder,HttpTransportType,LogLevel}=await import('@microsoft/signalr');
      if(!alive())return;
      if(!connection){
        connection=new HubConnectionBuilder().withUrl(origin+'/hubs/customer-trips',{
          accessTokenFactory:accessToken,transport:HttpTransportType.LongPolling,withCredentials:false,timeout:12000
        }).configureLogging(LogLevel.None).withAutomaticReconnect([0,2000,5000,15000]).build();
        connection.on('TripChanged',(payload:unknown)=>{
          const event=decodeTripChanged(payload);
          if(alive()&&event?.tripId.toLowerCase()===tripId.toLowerCase())onInvalidate();
        });
        connection.onreconnected(()=>{void subscribe().catch(()=>{if(alive())void connection?.stop().catch(()=>{});});});
        connection.onclose(()=>{if(alive()){failures++;schedule();}});
      }
      await connection.start();
      if(!alive()){await connection.stop();return;}
      await subscribe();failures=0;
    }catch{
      if(!alive())return;
      failures++;if(connection)await connection.stop().catch(()=>{});schedule();
    }
  }
  if(signal.aborted)return stop;
  signal.addEventListener('abort',stop,{once:true});
  void start();
  return stop;
}
