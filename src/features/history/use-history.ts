import { useCallback,useEffect,useMemo,useRef,useState } from 'react';
import { useSession } from '../session/session-provider';
import { createHistoryClient } from './history-client';
import { appendHistory,type HistoryDetail,type HistoryItem,type HistoryFilter } from './history-model';

export function useHistory({status='all',date=null}:HistoryFilter={status:'all',date:null}){
  const {request}=useSession();
  const client=useMemo(()=>createHistoryClient(request),[request]);
  const [items,setItems]=useState<HistoryItem[]>([]);
  const [cursor,setCursor]=useState<string|null>(null);
  const [pending,setPending]=useState(true);
  const [error,setError]=useState('');
  const filterKey=status+':'+(date??'all');
  const [resultFilter,setResultFilter]=useState(filterKey);
  const [selected,setSelected]=useState<string|null>(null);
  const [detail,setDetail]=useState<HistoryDetail|null>(null);
  const [detailError,setDetailError]=useState('');
  const [detailBusy,setDetailBusy]=useState(false);
  const listRequest=useRef<AbortController|null>(null),detailRequest=useRef<AbortController|null>(null);
  const page=useCallback(async(next:string|null)=>{
    if(next&&listRequest.current)return;
    listRequest.current?.abort();
    const scope=new AbortController();listRequest.current=scope;
    setPending(true);setError('');
    if(!next){setItems([]);setCursor(null);setResultFilter(filterKey);}
    try{
      const result=await client.page(next,scope.signal,{status,date});
      if(scope.signal.aborted)return;
      // A non-advancing cursor must never cause an endless load-more loop.
      if(next&&result.nextCursor===next)throw Error('INVALID_HISTORY_CURSOR');
      setItems(current=>next?appendHistory(current,result.items):result.items);
      setCursor(result.nextCursor);
    }catch{if(!scope.signal.aborted)setError('Chưa tải được lịch sử chuyến. Vui lòng thử lại.');}
    finally{if(!scope.signal.aborted){listRequest.current=null;setPending(false);}}
  },[client,status,date,filterKey]);
  useEffect(()=>{const timer=setTimeout(()=>void page(null),0);return()=>{clearTimeout(timer);listRequest.current?.abort();listRequest.current=null;detailRequest.current?.abort();};},[page]);
  const open=async(id:string)=>{
    detailRequest.current?.abort();
    const scope=new AbortController();detailRequest.current=scope;
    setSelected(id);setDetail(null);setDetailBusy(true);setDetailError('');
    try{const result=await client.detail(id,scope.signal);if(!scope.signal.aborted)setDetail(result);}
    catch{if(!scope.signal.aborted)setDetailError('Chưa tải được chi tiết chuyến. Vui lòng thử lại.');}
    finally{if(!scope.signal.aborted)setDetailBusy(false);}
  };
  const close=()=>{detailRequest.current?.abort();setSelected(null);setDetail(null);setDetailError('');setDetailBusy(false);};
  const current=resultFilter===filterKey;
  return {items:current?items:[],pending:!current||pending,error:current?error:'',cursor:current?cursor:null,refresh:()=>void page(null),more:()=>{if(cursor)void page(cursor);},selected,detail,detailBusy,detailError,open,close};
}
