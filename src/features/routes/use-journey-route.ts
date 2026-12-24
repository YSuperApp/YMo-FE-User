import { useEffect, useState } from 'react';
import { ApiError, createAppApiClient } from '@/services/api';
import type { JourneyDraft } from '../booking/booking-model';
import { createQuoteClient } from '../quotes/quote-client';
import { useSession } from '../session/session-provider';
import { decodeQuotePreview, liveQuotes, type FareQuote, type FareStatus } from '../quotes/quote-model';
import { routeRequest, type JourneyRoute, type RouteRequest } from './route-model';

export type RouteState =
  | { kind:'idle'|'loading'|'no-route'|'limited'|'unavailable' }
  | { kind:'ready'; route:JourneyRoute; quotes:FareQuote[]; fareStatus:FareStatus; minimumBillableDistanceMeters?:number };

export function useJourneyRoute(draft: JourneyDraft | null, enabled = true) {
  const request = routeRequest(draft);
  const {state:session,request:privateRequest}=useSession();
  const scope=session.status==="active"?JSON.stringify([session.identity,session.expiresAt]):null;
  // Key includes only actual endpoint representations and mode (Car4/Car7 share DRIVE).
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
    // Coalesce rapid mode/address edits and avoid duplicate requests from development remounts.
    const timer = setTimeout(() => {
      const parsed=JSON.parse(key) as {request:RouteRequest;scope:string|null};
      void Promise.resolve().then(() => parsed.scope
        ? privateRequest('/api/customer/quotes/preview',{method:'POST',body:parsed.request,signal:abort.signal,decode:value=>decodeQuotePreview(value,parsed.request.travelMode)})
        : client.preview(parsed.request,abort.signal)).then(
        preview => finish(preview.route ? {kind:'ready', route:preview.route, quotes:liveQuotes(preview.quotes), minimumBillableDistanceMeters:preview.minimumBillableDistanceMeters, fareStatus:preview.fareStatus==='available' && !liveQuotes(preview.quotes).length?'expired':preview.fareStatus} : {kind:'no-route'}),
        error => finish({kind:error instanceof ApiError && error.status === 429 ? 'limited' : 'unavailable'}),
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
  const state: RouteState = !key ? {kind:'idle'} : revision.key === key && result?.key === key && result.attempt === attempt ? result.state : {kind:'loading'};
  return {state, retry: () => setRevision(value => ({...value,attempt:value.attempt + 1})), mode:request?.travelMode};
}
