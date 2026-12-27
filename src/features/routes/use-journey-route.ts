import { useEffect, useState } from 'react';
import { createAppApiClient } from '@/services/api';
import type { JourneyDraft } from '../booking/booking-model';
import { createQuoteClient, QuotePreviewTimeoutMs } from '../quotes/quote-client';
import { useSession } from '../session/session-provider';
import { decodeQuotePreview, liveQuotes } from '../quotes/quote-model';
import { routeRequest, routeMatchesConfirmedStops, type RouteRequest } from './route-model';
import { vehicleFares, routeFailure, type RouteState } from './route-state';
export type { RouteState } from './route-state';

// Each mode owns its request, cancellation, result and expiry. Vehicle selection
// never discards the other mode's quote or issues a duplicate provider request.
function useModeJourneyRoute(draft: JourneyDraft | null, enabled: boolean) {
  const request = routeRequest(draft);
  const {state:session,request:privateRequest}=useSession();
  const scope=session.status==="active"?JSON.stringify([session.identity,session.expiresAt]):null;
  // Key includes exact endpoint representations, mode and authentication scope.
  const key = request && enabled ? JSON.stringify({request,scope}) : null;
  const [client] = useState(() => createQuoteClient(createAppApiClient));
  const [revision, setRevision] = useState({key, attempt:0});
  if (revision.key !== key) setRevision({key, attempt:revision.attempt + 1});
  const {attempt} = revision;
  const [result, setResult] = useState<{key:string; attempt:number; state:RouteState} | null>(null);

  useEffect(() => {
    if (!key) return;
    const abort = new AbortController();
    let active = true;
    const finish = (state:RouteState) => { if (active) setResult({ key, attempt, state }); };
    // Coalesce rapid address edits and avoid duplicate requests from development remounts.
    const timer = setTimeout(() => {
      const parsed=JSON.parse(key) as {request:RouteRequest;scope:string|null};
      void Promise.resolve().then(() => parsed.scope
        ? privateRequest('/api/customer/quotes/preview',{method:'POST',body:parsed.request,signal:abort.signal,timeoutMs:QuotePreviewTimeoutMs,decode:value=>decodeQuotePreview(value,parsed.request.travelMode)})
        : client.preview(parsed.request,abort.signal)).then(
        preview => finish(preview.route && !routeMatchesConfirmedStops(preview.route,parsed.request) ? {kind:'mismatch'} : preview.route ? {kind:'ready', route:preview.route, quotes:liveQuotes(preview.quotes), minimumBillableDistanceMeters:preview.minimumBillableDistanceMeters, fareStatus:preview.fareStatus==='available' && !liveQuotes(preview.quotes).length?'expired':preview.fareStatus} : {kind:'no-route'}),
        error => finish(routeFailure(error)),
      );
    }, 300);
    return () => { active = false; clearTimeout(timer); abort.abort(); };
  }, [key, attempt, client, privateRequest]);
  useEffect(() => {
    if(result?.state.kind !== 'ready' || !result.state.quotes.length) return;
    const next=Math.min(...result.state.quotes.map(quote=>Date.parse(quote.expiresAt)));
    const timer=setTimeout(() => {
      setResult(current=>{
        if(current!==result || current.state.kind!=='ready') return current;
        const surviving=liveQuotes(current.state.quotes);
        return {...current,state:{...current.state,quotes:surviving,fareStatus:surviving.length?'available':'expired'}};
      });
    },Math.max(0,Math.min(next-Date.now()+50,2147483647)));
    return ()=>clearTimeout(timer);
  },[result]);
  // Invalidate the displayed result immediately, before the effect/request for the new route starts.
  const state: RouteState = !key ? {kind:draft && !draft.isExample && !request && enabled ? 'unconfirmed' : 'idle'} : revision.key === key && result?.key === key && result.attempt === attempt ? result.state : {kind:'loading'};
  return {state, retry: () => setRevision(value => ({...value,attempt:value.attempt + 1}))};
}

export function useJourneyRoute(draft: JourneyDraft | null, enabled = true) {
  const bike = useModeJourneyRoute(draft ? {...draft, vehicleId:'motorbike'} : null, enabled);
  const car = useModeJourneyRoute(draft ? {...draft, vehicleId:'car4'} : null, enabled);
  const mode = routeRequest(draft)?.travelMode;
  const selected = mode === 'DRIVE' ? car : bike;
  const fares = vehicleFares(bike.state, car.state);
  return {
    state:selected.state, mode, fares, retry:selected.retry,
    retryFares: () => {
      if (fares.motorbike.status !== 'available' && fares.motorbike.status !== 'loading') bike.retry();
      if ([fares.car4, fares.car7].some(fare => fare.status !== 'available' && fare.status !== 'loading')) car.retry();
    },
  };
}
