import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {AppState} from 'react-native';
import {useSession} from '../session/session-provider';
import {createTripClient,type CustomerTrip} from '../trips/trip-client';
import {mergeTrip} from '../trips/trip-state';
import {createScheduleClient,type ScheduleFilter,type ScheduleItem} from './schedule-model';

export function useSchedules(status:ScheduleFilter) {
  const {request}=useSession();
  const client=useMemo(()=>createScheduleClient(request),[request]),trips=useMemo(()=>createTripClient(request),[request]);
  const [result,setResult]=useState<{status:ScheduleFilter;items:ScheduleItem[];cursor:string|null}>({status,items:[],cursor:null});
  const [counts,setCounts]=useState({upcoming:0,cancelled:0}),[pending,setPending]=useState(true),[error,setError]=useState('');
  const [loadingMore,setLoadingMore]=useState(false);
  const [selected,setSelected]=useState<string|null>(null),[detail,setDetail]=useState<CustomerTrip|null>(null);
  const [detailBusy,setDetailBusy]=useState(false),[detailError,setDetailError]=useState('');
  const listRequest=useRef<AbortController|null>(null),detailRequest=useRef<AbortController|null>(null);
  const page=useCallback(async(next:string|null)=>{
    if(next&&listRequest.current)return;
    listRequest.current?.abort();const scope=new AbortController();listRequest.current=scope;
    setPending(true);setLoadingMore(!!next);setError('');
    setResult(previous=>previous.status===status?previous:{status,items:[],cursor:null});
    try {
      const value=await client.page(status,next,scope.signal);if(scope.signal.aborted)return;
      if(next&&value.nextCursor===next)throw Error('SCHEDULE_CURSOR_REPEATED');
      setResult(previous=>({status,items:next?[...new Map([...previous.items,...value.items].map(item=>[item.id,item])).values()]:value.items,cursor:value.nextCursor}));
      setCounts({upcoming:value.upcomingCount,cancelled:value.cancelledCount});
    }catch{if(!scope.signal.aborted)setError('Chưa tải được lịch đặt xe. Vui lòng thử lại.');}
    finally{if(!scope.signal.aborted){listRequest.current=null;setPending(false);setLoadingMore(false);}}
  },[client,status]);
  useEffect(()=>{
    const initial=setTimeout(()=>void page(null),0);
    const foreground=AppState.addEventListener('change',value=>{if(value==='active')void page(null);});
    const timer=status==='upcoming'?setInterval(()=>{if(AppState.currentState==='active'&&!listRequest.current)void page(null);},30000):undefined;
    return()=>{clearTimeout(initial);clearInterval(timer);foreground.remove();listRequest.current?.abort();listRequest.current=null;};
  },[page,status]);
  useEffect(()=>()=>{detailRequest.current?.abort();},[]);
  const open=useCallback(async(id:string,quiet=false)=>{
    if(quiet&&detailRequest.current)return;
    detailRequest.current?.abort();const scope=new AbortController();detailRequest.current=scope;
    if(!quiet){setSelected(id);setDetail(null);}setDetailBusy(true);setDetailError('');
    try {const value=await trips.detail(id,scope.signal);if(!scope.signal.aborted)setDetail(previous=>previous?.id===id?mergeTrip(previous,value):value);}
    catch{if(!scope.signal.aborted)setDetailError('Chưa tải được chi tiết lịch đặt xe. Vui lòng thử lại.');}
    finally{if(!scope.signal.aborted){detailRequest.current=null;setDetailBusy(false);}}
  },[trips]);
  useEffect(()=>{
    if(!selected)return;
    const timer=setInterval(()=>{if(AppState.currentState==='active')void open(selected,true);},15000);
    return()=>clearInterval(timer);
  },[selected,open]);
  async function cancel(){
    if(!detail||detailRequest.current)return;
    const scope=new AbortController();detailRequest.current=scope;setDetailBusy(true);setDetailError('');
    try {const value=await trips.cancel(detail.id,scope.signal);if(!scope.signal.aborted){setDetail(value);void page(null);}}
    catch {
      if(scope.signal.aborted)return;
      try{const value=await trips.detail(detail.id,scope.signal);if(!scope.signal.aborted){setDetail(value);if(value.status==='cancelled'){void page(null);return;}}}catch{}
      if(!scope.signal.aborted)setDetailError('Chưa xác nhận được hủy lịch. Vui lòng kiểm tra lại trạng thái.');
    }finally{if(!scope.signal.aborted){detailRequest.current=null;setDetailBusy(false);}}
  }
  function close(){detailRequest.current?.abort();detailRequest.current=null;setSelected(null);setDetail(null);setDetailError('');setDetailBusy(false);void page(null);}
  const current=result.status===status;
  return {items:current?result.items:[],cursor:current?result.cursor:null,pending:!current||pending,error:current?error:'',counts,loadingMore,
    refresh:()=>void page(null),retry:()=>void page(current?result.cursor:null),more:()=>{if(current&&result.cursor&&!pending&&!error)void page(result.cursor);},selected,detail,detailBusy,detailError,open,close,cancel};
}
