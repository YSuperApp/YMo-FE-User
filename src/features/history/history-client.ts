import type { ApiClient } from '../../services/api/client.ts';
import { decodeHistoryDetail,decodeHistoryPage,HISTORY_LIMIT,validHistoryId } from './history-model.ts';

export function createHistoryClient(request:ApiClient['request']){
  return {
    page:(cursor:string|null,signal?:AbortSignal)=>request('/api/customer/trips/history?limit='+HISTORY_LIMIT+(cursor?'&cursor='+encodeURIComponent(cursor):''),{signal,decode:decodeHistoryPage}),
    detail:(id:string,signal?:AbortSignal)=>{
      if(!validHistoryId(id))throw new Error('INVALID_HISTORY_ID');
      return request('/api/customer/trips/history/'+id,{signal,decode:val=>decodeHistoryDetail(val,id)});
    },
  };
}
