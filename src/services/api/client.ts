import { PublicResponseCache } from './cache.ts';
import { apiOrigin, apiUrl, bounded } from './config.ts';
import { withDeadline, retryDelay } from './deadline.ts';
import { ApiError } from './errors.ts';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type ApiClientOptions = {
  baseUrl?: string; allowLocalHttp?: boolean; timeoutMs?: number; retries?: number;
  fetch?: typeof globalThis.fetch;
  getAccessToken?: () => string | null | Promise<string | null>;
};
export type ApiRequest<T> = {
  decode: (value: unknown) => T; method?: Method; body?: unknown;
  responseType?: 'json' | 'text'; signal?: AbortSignal; cacheTtlMs?: number; timeoutMs?: number;
};
export function createApiClient(options: ApiClientOptions) {
  const origin = apiOrigin(options.baseUrl, options.allowLocalHttp);
  const timeout = bounded(options.timeoutMs ?? 12000, 1, 60000);
  const retries = bounded(options.retries ?? 1, 0, 2);
  if (!Number.isInteger(retries)) throw new ApiError('configuration');
  const send = options.fetch ?? globalThis.fetch;
  const cache = new PublicResponseCache();
  let generation = 0;
  const clearCache = () => { generation++; cache.clear(); };
  async function request<T>(path: string, input: ApiRequest<T>): Promise<T> {
    const url = apiUrl(origin, path), method = input.method ?? 'GET';
    const ttl = bounded(input.cacheTtlMs ?? 0, 0, 60000);
    const requestTimeout = bounded(input.timeoutMs ?? timeout, 1, 60000);
    if (method === 'GET' && input.body !== undefined) throw new ApiError('configuration');
    if (input.signal?.aborted) throw new ApiError('cancelled');
    const cacheable = method === 'GET' && ttl > 0 && !options.getAccessToken;
    const epoch = generation;
    const cacheKey = (input.responseType ?? 'json') + ':' + url;
    const decode = (text: string | undefined): T => {
      try { return input.decode(text === undefined ? undefined : input.responseType === 'text' ? text : JSON.parse(text)); }
      catch { throw new ApiError('invalid-response'); }
    };
    const cached = cacheable ? cache.get(cacheKey, ttl) : undefined;
    if (cached !== undefined) return decode(cached);
    if (method !== 'GET') clearCache();
    try {
      return await withDeadline(async signal => {
        const headers = new Headers({ Accept: input.responseType === 'text' ? 'text/plain' : 'application/json' });
        try {
          const token = await options.getAccessToken?.();
          if (token) headers.set('Authorization', 'Bearer ' + token);
        } catch { throw new ApiError('configuration'); }
        let body: BodyInit | undefined;
        try {
          if (input.body !== undefined) {
            if (typeof FormData !== 'undefined' && input.body instanceof FormData) body = input.body;
            else {
              body = JSON.stringify(input.body);
              if (body === undefined) throw new Error();
              headers.set('Content-Type', 'application/json');
            }
          }
        }
        catch { throw new ApiError('configuration'); }
        for (let attempt = 0; ; attempt++) {
          if (signal.aborted) throw new ApiError('cancelled');
          let response: Response;
          try { response = await send(url, { method, headers, body, signal, credentials: 'omit', redirect: 'error', cache: 'no-store' }); }
          catch {
            if (signal.aborted) throw new ApiError('cancelled');
            if (method !== 'GET' || attempt >= retries) throw new ApiError('network');
            await retryDelay(250 * 2 ** attempt, signal); continue;
          }
          if (!response.ok) {
            if (response.status === 401) clearCache();
            const retryable = [408, 429, 502, 503, 504].includes(response.status);
            const header = response.headers.get('Retry-After');
            const after = header === null ? 250 * 2 ** attempt : /^\d+$/.test(header) ? Number(header) * 1000 : Math.max(0, Date.parse(header) - Date.now());
            if (method === 'GET' && retryable && attempt < retries && Number.isFinite(after) && after <= 5000) {
              // Do not retain failed payloads, which can include internal or personal data.
              await response.body?.cancel().catch(() => {});
              await retryDelay(after, signal); continue;
            }
            throw new ApiError('http', response.status);
          }
          let text: string | undefined;
          try { text = response.status === 204 ? undefined : await response.text(); }
          catch { throw new ApiError('network'); }
          const value = decode(text);
          if (cacheable && !/no-store|no-cache|private/i.test(response.headers.get('Cache-Control') ?? '') && text !== undefined && text.length <= 256000 && generation === epoch && !signal.aborted) cache.set(cacheKey, text, ttl);
          return value;
        }
      }, requestTimeout, input.signal);
    } finally { if (method !== 'GET') clearCache(); }
  }
  return { request, clearCache };
}
export type ApiClient = ReturnType<typeof createApiClient>;
