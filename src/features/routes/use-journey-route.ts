import { useEffect, useState } from 'react';
import { ApiError, createAppApiClient } from '@/services/api';
import type { JourneyDraft } from '../booking/booking-model';
import { createRouteClient } from './route-client';
import { routeRequest, type JourneyRoute, type RouteRequest } from './route-model';

export type RouteState =
  | { kind:'idle'|'loading'|'no-route'|'limited'|'unavailable' }
  | { kind:'ready'; route:JourneyRoute };

export function useJourneyRoute(draft: JourneyDraft | null, enabled = true) {
  const request = routeRequest(draft);
  // Key includes only actual endpoint representations and mode (Car4/Car7 share DRIVE).
  const key = request && enabled ? JSON.stringify(request) : null;
  const [client] = useState(() => createRouteClient(createAppApiClient));
  const [revision, setRevision] = useState({key, attempt:0});
  if (revision.key !== key) setRevision({key, attempt:revision.attempt + 1});
  const {attempt} = revision;
  const [result, setResult] = useState<{key:string; attempt:number; state:RouteState} | null>(null);

  useEffect(() => {
    if (!key) return;
    const abort = new AbortController();
    let active = true;
    const finish = (state:RouteState) => { if (active) setResult({ key, attempt, state }); };
    // Coalesce rapid mode/address edits and avoid duplicate requests from development remounts.
    const timer = setTimeout(() => {
      void Promise.resolve().then(() => client.preview(JSON.parse(key) as RouteRequest, abort.signal)).then(
        route => finish(route ? {kind:'ready', route} : {kind:'no-route'}),
        error => finish({kind:error instanceof ApiError && error.status === 429 ? 'limited' : 'unavailable'}),
      );
    }, 300);
    return () => { active = false; clearTimeout(timer); abort.abort(); };
  }, [key, attempt, client]);
  // Invalidate the displayed result immediately, before the effect/request for the new route starts.
  const state: RouteState = !key ? {kind:'idle'} : revision.key === key && result?.key === key && result.attempt === attempt ? result.state : {kind:'loading'};
  return {state, retry: () => setRevision(value => ({...value,attempt:value.attempt + 1})), mode:request?.travelMode};
}
