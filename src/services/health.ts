import type { ApiClient } from './api/client.ts';

/** Existing public health endpoint; does not imply Customer/Driver APIs are ready. */
export function readBackendHealth(client: ApiClient, signal?: AbortSignal) {
  return client.request('/health', { responseType: 'text', signal, decode(value) {
    if (value !== 'Healthy') throw new Error('Invalid health response');
    return { status: 'healthy' as const };
  } });
}
