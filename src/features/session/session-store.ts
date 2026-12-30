import { apiOrigin } from '../../services/api/config.ts';
import { connectTripFeed } from '../trips/trip-realtime.ts';
import { unavailableSuperAppAdapter, type SuperAppSessionAdapter, type CustomerSessionLease } from '../../integrations/superapp/session-adapter.ts';
import { withDeadline } from '../../services/api/deadline.ts';
import { createApiClient, type ApiClientOptions, type ApiClient, type ApiRequest } from '../../services/api/client.ts';
import { ApiError } from '../../services/api/errors.ts';
import { decodeGrant, decodeSuperAppGrant, decodeIdentity, sameIdentity, YMO_LEASE_MAX_MS, type CustomerIdentity } from './contracts.ts';

type Reason = 'none' | 'expired' | 'denied' | 'unavailable' | 'connection' | 'logged-out';
export type SessionSnapshot = Readonly<{ status: 'guest' | 'signing-in' | 'validating' | 'active'; reason: Reason; identity?: CustomerIdentity; expiresAt?: number; mode?: 'dev' | 'superapp' }>;
const guest: SessionSnapshot = Object.freeze({ status: 'guest', reason: 'none' });
/** One store per mounted app/SSR request. Tokens never enter the public snapshot or persistence. */
export function createSessionStore(options: Omit<ApiClientOptions, 'getAccessToken'>, now = Date.now) {
  let snapshot = guest, token: string | null = null, expiry = 0, epoch = 0;
  let scope = new AbortController(), timer: ReturnType<typeof setTimeout> | undefined;
  let hostRevoke: CustomerSessionLease['revoke'] | null = null, detachHost: (() => void) | null = null;
  let hostConnection: object | null = null;
  let mode: 'dev' | 'superapp' = 'dev';
  const timeout = options.timeoutMs ?? 12000;
  const listeners = new Set<() => void>();
  const publish = (next: SessionSnapshot) => { snapshot = Object.freeze(next); listeners.forEach(listener => listener()); };
  let publicApi: ApiClient | undefined, privateApi: ApiClient | undefined;
  try { publicApi = createApiClient(options); privateApi = createApiClient({ ...options, getAccessToken: () => token }); }
  catch { /* Missing runtime config must leave the public Guest shell usable. */ }
  function reset(reason: Reason = 'none') {
    epoch++; scope.abort(); scope = new AbortController(); clearTimeout(timer); timer = undefined;
    const detach = detachHost; detachHost = null; hostRevoke = null; hostConnection = null; mode = 'dev';
    try { detach?.(); } catch { /* A broken host unsubscribe cannot retain authenticated state. */ }
    token = null; expiry = 0; publicApi?.clearCache(); privateApi?.clearCache(); publish({ status: 'guest', reason });
  }
  const live = () => { if (token && now() >= expiry) reset('expired'); return snapshot.status === 'active' && !!token; };
  function activate(identity: CustomerIdentity) {
    publish({ status: 'active', reason: 'none', identity, expiresAt: expiry, mode });
    clearTimeout(timer); timer = setTimeout(() => reset('expired'), Math.max(0, expiry - now()));
  }
  const clientFor = (bearer: string) => createApiClient({ ...options, retries: 0, getAccessToken: () => bearer });
  async function revoke(bearer: string) {
    await clientFor(bearer).request('/api/customer/dev-session/logout', { method: 'POST', decode: value => {
      if (value !== undefined) throw Error();
    } });
  }
  async function login(account: string, secret: string) {
    if (snapshot.status === 'signing-in' || snapshot.status === 'validating' || snapshot.status === 'active') return;
    reset(); const attempt = epoch; publish({ status: 'signing-in', reason: 'none' });
    let candidate: string | undefined;
    try {
      if (!publicApi) throw new ApiError('configuration');
      if (!/^[A-Za-z0-9_-]{1,48}$/.test(account) || !secret || secret.length > 72) throw new ApiError('http', 400);
      const grant = await publicApi.request('/api/customer/dev-session', { method: 'POST', body: { account, secret }, decode: decodeGrant, signal: scope.signal });
      candidate = grant.accessToken;
      const end = Date.parse(grant.expiresAt);
      if (end <= now() || end - now() > 900000 || !grant.identity.subject.startsWith('dev:')) throw new ApiError('invalid-response');
      const identity = await clientFor(candidate).request('/api/customer/identity', { decode: decodeIdentity, signal: scope.signal });
      if (!sameIdentity(identity, grant.identity)) throw new ApiError('invalid-response');
      if (epoch !== attempt) { await revoke(candidate).catch(() => {}); return; }
      if (end <= now()) throw new ApiError('http', 401);
      token = candidate; expiry = end; activate(identity);
    } catch (error) {
      if (candidate) await revoke(candidate).catch(() => {});
      if (attempt === epoch) reset(error instanceof ApiError && error.status === 404 ? 'unavailable' :
        error instanceof ApiError && (error.status === 400 || error.status === 401) ? 'denied' : 'connection');
    }
  }
  async function logout() {
    const previous = token, release = hostRevoke; reset('logged-out'); const attempt = epoch;
    if (previous) try { if (release) await withDeadline(signal => release(signal), timeout); else await revoke(previous); } catch (error) {
      if (attempt === epoch && !(error instanceof ApiError && error.status === 401)) publish({ status: 'guest', reason: 'connection' });
    }
  }
  async function connectSuperApp(adapter: SuperAppSessionAdapter = unavailableSuperAppAdapter): Promise<boolean> {
    if (!adapter.available || snapshot.status === 'signing-in' || snapshot.status === 'validating') return false;
    const previous = token, previousRelease = hostRevoke;
    reset(); const attempt = epoch; publish({ status: 'signing-in', reason: 'none' });
    let lease: CustomerSessionLease | undefined;
    const release = async (value: CustomerSessionLease) => {
      if (typeof value?.revoke === 'function') await withDeadline(signal => value.revoke(signal), timeout).catch(() => {});
    };
    try {
      if (previous) {
        if (previousRelease) await withDeadline(signal => previousRelease(signal), timeout);
        else await revoke(previous);
      }
      if (attempt !== epoch) return false;
      const connection = {}; hostConnection = connection;
      const detach = adapter.onRevoked(() => {
        if (hostConnection !== connection) return;
        const releaseActive = hostRevoke; reset('expired');
        if (releaseActive) void withDeadline(signal => releaseActive(signal), timeout).catch(() => {});
      });
      if (typeof detach !== 'function') throw new ApiError('configuration');
      if (attempt !== epoch) { detach(); return false; }
      detachHost = detach;
      lease = await withDeadline(async signal => {
        const value = await adapter.acquire(signal);
        if (signal.aborted || attempt !== epoch) { await release(value); throw new ApiError('cancelled'); }
        return value;
      }, timeout, scope.signal);
      const grant = decodeSuperAppGrant(lease, now());
      const end = Date.parse(grant.expiresAt);
      if (typeof lease.revoke !== 'function' || end <= now() || end - now() > YMO_LEASE_MAX_MS) throw new ApiError('invalid-response');
      const identity = await clientFor(grant.accessToken).request('/api/customer/identity', { decode: decodeIdentity, signal: scope.signal });
      if (attempt !== epoch) { await release(lease); return false; }
      if (!sameIdentity(identity, grant.identity) || end <= now()) throw new ApiError('invalid-response');
      token = grant.accessToken; expiry = end; mode = 'superapp'; hostRevoke = lease.revoke.bind(lease);
      activate(identity); return true;
    } catch {
      if (lease) await release(lease);
      if (attempt === epoch) reset('connection');
      return false;
    }
  }
  async function restore() {
    if (!live()) return;
    const bearer = token!, identity = snapshot.identity!;
    epoch++; const attempt = epoch;
    scope.abort(); scope = new AbortController(); privateApi?.clearCache();
    publish({ status: 'validating', reason: 'none' });
    try {
      const current = await clientFor(bearer).request('/api/customer/identity', { decode: decodeIdentity, signal: scope.signal });
      if (attempt !== epoch) return;
      if (!sameIdentity(current, identity)) throw new ApiError('invalid-response');
      if (now() >= expiry) { reset('expired'); return; }
      activate(current);
    } catch { if (attempt === epoch) reset('connection'); }
  }
  async function request<T>(path: string, input: ApiRequest<T>): Promise<T> {
    if (!live()) throw new ApiError('http', 401);
    if (!privateApi) throw new ApiError('configuration');
    const attempt = epoch, sessionSignal = scope.signal, signal = new AbortController();
    const abort = () => signal.abort();
    sessionSignal.addEventListener('abort', abort, { once: true }); input.signal?.addEventListener('abort', abort, { once: true });
    if (input.signal?.aborted || sessionSignal.aborted) abort();
    try {
      const result = await privateApi.request(path, { ...input, signal: signal.signal, cacheTtlMs: 0 });
      if (attempt !== epoch || signal.signal.aborted || !live()) throw new ApiError('cancelled');
      return result;
    } catch (error) {
      if (attempt === epoch && error instanceof ApiError && error.status === 401) reset('expired');
      throw error;
    } finally { sessionSignal.removeEventListener('abort', abort); input.signal?.removeEventListener('abort', abort); }
  }
  function startTripFeed(tripId:string,onInvalidate:()=>void):()=>void {
    if(!live())return ()=>{};
    const attempt=epoch, signal=scope.signal;
    try {
      const origin=apiOrigin(options.baseUrl,options.allowLocalHttp);
      return connectTripFeed(origin,tripId,()=>attempt===epoch&&!signal.aborted&&live()?token!:'',
        signal,()=>{if(attempt===epoch&&!signal.aborted&&live())onInvalidate();});
    } catch { return ()=>{}; }
  }
  return { getSnapshot: () => snapshot, getServerSnapshot: () => guest,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    login, logout, restore, connectSuperApp, request, startTripFeed, dispose: () => { reset(); listeners.clear(); } };
}
export type SessionStore = ReturnType<typeof createSessionStore>;
