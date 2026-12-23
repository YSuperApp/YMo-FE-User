import { createApiClient, type ApiClientOptions } from './client.ts';

/** Create per session/request; no module-global cache shared across SSR users. */
export function createAppApiClient(options: Omit<ApiClientOptions, 'baseUrl' | 'allowLocalHttp'> = {}) {
  return createApiClient({ ...options, baseUrl: process.env.EXPO_PUBLIC_API_BASE_URL,
    allowLocalHttp: process.env.NODE_ENV !== 'production' });
}
export { createApiClient } from './client.ts';
export type { ApiClient, ApiRequest } from './client.ts';
export { ApiError } from './errors.ts';
