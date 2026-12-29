import {useCallback,useEffect,useRef,useState,type PropsWithChildren} from 'react';
import {AppState,Pressable,StyleSheet,View} from 'react-native';
import {router} from 'expo-router';
import {useSession} from '../session/session-provider';
import {ThemedText} from '@/components/themed-text';
import {decodeNotices,type NoticePage,type PushStatus} from './notification-model';
import {enableCustomerPush,listenCustomerPush} from './customer-push';
import {CustomerNotificationsContext,useCustomerNotifications} from './customer-notifications-context';
export {useCustomerNotifications} from './customer-notifications-context';

const empty:NoticePage={items:[],unreadCount:0};
export function CustomerNotificationsProvider({children}:PropsWithChildren) {
  const {state,request,registerLogoutCleanup}=useSession();
  const owner=state.status==='active'?JSON.stringify(state.identity):'';
  const [mail,setMail]=useState({owner,page:empty,error:''});
  const [push,setPush]=useState<{owner:string;status:PushStatus;busy:boolean}>({owner,status:'default',busy:false});
  const [bulk,setBulk]=useState({owner,busy:false});
  const {page,error}=mail.owner===owner?mail:{page:empty,error:''};
  const pushStatus=push.owner===owner?push.status:'default';
  const enabling=push.owner===owner&&push.busy;
  const markingAll=bulk.owner===owner&&bulk.busy;
  const scope=useRef<AbortController|null>(null),revoke=useRef<(()=>Promise<void>)|undefined>(undefined),registering=useRef<AbortSignal|null>(null);
  const bulkRequest=useRef<AbortSignal|null>(null),refreshRevision=useRef(0);
  const refresh=useCallback(async()=>{
    const signal=scope.current?.signal;if(!owner||!signal||signal.aborted)return;
    const revision=++refreshRevision.current;
    try{const value=await request('/api/customer/notifications',{signal,decode:decodeNotices});if(!signal.aborted&&revision===refreshRevision.current)setMail({owner,page:value,error:''});}
    catch{if(!signal.aborted&&revision===refreshRevision.current)setMail(previous=>({owner,page:previous.owner===owner?previous.page:empty,error:'Chưa tải được thông báo. Vui lòng thử lại.'}));}
  },[owner,request]);
  const setup=useCallback(async(prompt:boolean)=>{
    const signal=scope.current?.signal;if(!owner||!signal||signal.aborted||registering.current===signal)return;
    registering.current=signal;if(prompt)setPush(previous=>({owner,status:previous.owner===owner?previous.status:'default',busy:true}));
    try{const result=await enableCustomerPush(request,prompt,signal);if(!signal.aborted){setPush({owner,status:result.status,busy:false});if(result.revoke)revoke.current=result.revoke;}}
    catch{if(!signal.aborted)setPush({owner,status:'unavailable',busy:false});}
    finally{if(registering.current===signal)registering.current=null;}
  },[owner,request]);
  useEffect(()=>{
    const controller=new AbortController();scope.current=controller;
    revoke.current=undefined;
    if(!owner)return ()=>controller.abort();
    const initial=setTimeout(()=>{void refresh();void setup(false);},0);
    let stop:(()=>void)|undefined;
    void listenCustomerPush(()=>void refresh(),()=>{void refresh();router.push('/schedule');},controller.signal)
      .then(cleanup=>{stop=cleanup;if(controller.signal.aborted)cleanup();}).catch(()=>{});
    const timer=setInterval(()=>{if(AppState.currentState==='active')void refresh();},30000);
    const listener=AppState.addEventListener('change',value=>{if(value==='active'){void refresh();void setup(false);}});
    const unregister=registerLogoutCleanup(async()=>{controller.abort();await revoke.current?.();});
    return ()=>{controller.abort();clearTimeout(initial);clearInterval(timer);listener.remove();stop?.();unregister();};
  },[owner,refresh,setup,registerLogoutCleanup]);
  const read=useCallback(async(id:string)=>{
    const signal=scope.current?.signal;if(!signal||signal.aborted)return;
    try{await request('/api/customer/notifications/'+id+'/read',{method:'POST',signal,decode:()=>undefined});await refresh();}
    catch{if(!signal.aborted)setMail(previous=>({...previous,error:'Chưa đánh dấu được thông báo.'}));}
  },[refresh,request]);
  const readAll=useCallback(async()=>{
    const signal=scope.current?.signal;if(!owner||!signal||signal.aborted||bulkRequest.current===signal)return;
    bulkRequest.current=signal;refreshRevision.current++;setBulk({owner,busy:true});
    try{await request('/api/customer/notifications/read-all',{method:'POST',signal,decode:()=>undefined});if(!signal.aborted)await refresh();}
    catch{if(!signal.aborted)setMail(previous=>({owner,page:previous.owner===owner?previous.page:empty,error:'Chưa đánh dấu được tất cả thông báo. Vui lòng thử lại.'}));}
    finally{if(bulkRequest.current===signal)bulkRequest.current=null;if(!signal.aborted)setBulk({owner,busy:false});}
  },[owner,refresh,request]);
  return <CustomerNotificationsContext.Provider value={{page,error,pushStatus,enabling,enable:()=>setup(true),refresh,read,markingAll,readAll}}>{children}</CustomerNotificationsContext.Provider>;
}
const pushMessages:Record<PushStatus,string>={
  default:'Bật thông báo để nhận nhắc lịch khi bạn đóng ứng dụng.',enabled:'Đã bật thông báo nhắc lịch trên thiết bị này.',
  denied:'Quyền thông báo đang bị tắt. Hãy bật lại trong cài đặt thiết bị hoặc trình duyệt.',unsupported:'Thiết bị này chưa hỗ trợ thông báo ngoài ứng dụng. Bạn vẫn có thể xem nhắc lịch trong hộp thư.',
  unconfigured:'Thông báo ngoài ứng dụng chưa được cấu hình cho thiết bị này. Nhắc lịch vẫn được lưu trong hộp thư.',
  unavailable:'Chưa bật được thông báo trên thiết bị này. Vui lòng thử lại.',
};
export function ScheduleReminderOptIn(){
  const {pushStatus,enabling,enable}=useCustomerNotifications();
  return <View style={s.optIn}><ThemedText style={s.small} accessibilityLiveRegion="polite">{pushMessages[pushStatus]}</ThemedText>
    {pushStatus!=='enabled'&&pushStatus!=='unsupported'&&<Pressable accessibilityRole="button" disabled={enabling} onPress={()=>void enable()} style={s.enable}>
      <ThemedText type="linkPrimary" style={s.small}>{enabling?'Đang bật thông báo…':'Bật thông báo nhắc lịch'}</ThemedText>
    </Pressable>}
  </View>;
}
const s=StyleSheet.create({optIn:{gap:4},small:{fontSize:12,lineHeight:19},enable:{minHeight:44,justifyContent:'center'}});
