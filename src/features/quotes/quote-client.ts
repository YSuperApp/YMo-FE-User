import type { ApiClient } from '../../services/api/client.ts';
import type { RouteRequest } from '../routes/route-model.ts';
import { decodeQuotePreview } from './quote-model.ts';

export function createQuoteClient(api: ApiClient | (() => ApiClient)) {
  return {
    preview:(input:RouteRequest, signal?:AbortSignal)=>(typeof api==='function'?api():api)
      .request('/api/customer/quotes/preview',{method:'POST',body:input,signal,decode:value=>decodeQuotePreview(value,input.travelMode)}),
  };
}
