import type { ApiClient } from '../../services/api/client.ts';
import type { RouteRequest } from '../routes/route-model.ts';
import { decodeQuotePreview } from './quote-model.ts';

// Render may need to wake up, and the server also calls Google Routes and its fare store.
// Keep the longer deadline scoped to read-only quote previews; never retry booking mutations.
export const QuotePreviewTimeoutMs = 45000;

export function createQuoteClient(api: ApiClient | (() => ApiClient)) {
  return {
    preview:(input:RouteRequest, signal?:AbortSignal)=>(typeof api==='function'?api():api)
      .request('/api/customer/quotes/preview',{method:'POST',body:input,signal,timeoutMs:QuotePreviewTimeoutMs,decode:value=>decodeQuotePreview(value,input.travelMode)}),
  };
}
