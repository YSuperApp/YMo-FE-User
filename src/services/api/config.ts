import { ApiError } from './errors.ts';

export function apiOrigin(value: string | undefined, allowLocalHttp = false): string {
  try {
    if (!value || value !== value.trim()) throw new Error();
    const url = new URL(value);
    const localHttp = allowLocalHttp && url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if ((url.protocol !== 'https:' && !localHttp) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error();
    return url.origin;
  } catch { throw new ApiError('configuration'); }
}
export function apiUrl(origin: string, path: string): string {
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\') || path.includes('#')) throw new ApiError('configuration');
  const url = new URL(path, origin);
  if (url.origin !== origin) throw new ApiError('configuration');
  return url.href;
}
export function bounded(value: number, min: number, max: number): number {
  if (!Number.isFinite(value) || value < min || value > max) throw new ApiError('configuration');
  return value;
}
