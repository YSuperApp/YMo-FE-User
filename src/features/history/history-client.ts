import type { ApiClient } from '../../services/api/client.ts';
import { decodeHistoryDetail,decodeHistoryPage,HISTORY_LIMIT,validHistoryId,type HistoryFilter } from './history-model.ts';
import { historyDayKey,isHistoryDate } from './history-calendar.ts';

export function createHistoryClient(request:ApiClient['request']){
  return {
    page:(cursor:string|null,signal?:AbortSignal,filters:HistoryFilter={status:'all',date:null})=>{
      if(!['all','completed','cancelled'].includes(filters.status)||(filters.date!==null&&!isHistoryDate(filters.date)))throw new Error('INVALID_HISTORY_FILTER');
      const query=new URLSearchParams({limit:String(HISTORY_LIMIT)});
      if(cursor)query.set('cursor',cursor);
      if(filters.status!=='all')query.set('status',filters.status);
      if(filters.date)query.set('date',filters.date);
      return request('/api/customer/trips/history?'+query,{signal,decode:value=>{
        const page=decodeHistoryPage(value);
        if(page.items.some(item=>filters.status!=='all'&&item.status!==filters.status||filters.date!==null&&historyDayKey(item.createdAt)!==filters.date))throw new Error('INVALID_HISTORY_FILTER_RESPONSE');
        return page;
      }});
    },
    detail:(id:string,signal?:AbortSignal)=>{
      if(!validHistoryId(id))throw new Error('INVALID_HISTORY_ID');
      return request('/api/customer/trips/history/'+id,{signal,decode:val=>decodeHistoryDetail(val,id)});
    },
  };
}
