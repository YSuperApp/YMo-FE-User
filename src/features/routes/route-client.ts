import type { ApiClient } from '../../services/api/client.ts';
import { decodeRoute, type RouteRequest } from './route-model.ts';

export function createRouteClient(api: ApiClient | (() => ApiClient)) {
  return {
    preview: (input: RouteRequest, signal?: AbortSignal) => (typeof api === 'function' ? api() : api)
      .request('/api/customer/routes/preview', { method:'POST', body:input, signal, decode:value => decodeRoute(value, input.travelMode) }),
  };
}
