import type { VehicleId } from '../booking/booking-model.ts';
import { decodeRoute, type JourneyRoute, type RouteMode } from '../routes/route-model.ts';

export type FareQuote = { quoteId:string; serviceId:VehicleId; amount:number; currency:'VND'; expiresAt:string };
export type FareStatus = 'available' | 'unavailable' | 'no-route' | 'expired';
export type QuotePreview = { route:JourneyRoute|null; quotes:FareQuote[]; fareStatus:FareStatus; minimumBillableDistanceMeters?:number };
export function decodeQuotePreview(value:unknown, mode:RouteMode):QuotePreview {
  const route=decodeRoute(value,mode);
  if (!value || typeof value!=='object' || !('quotes' in value) || !('fareStatus' in value) || !Array.isArray(value.quotes)) throw new Error('INVALID_QUOTE');
  const expected:VehicleId[]=mode==='DRIVE'?['car4','car7']:['motorbike'];
  const status=value.fareStatus;
  if(status==='no-route' && !route && value.quotes.length===0) return {route:null,quotes:[],fareStatus:status};
  if(status==='unavailable' && route && value.quotes.length===0) return {route,quotes:[],fareStatus:status};
  if(status!=='available'||!route||value.quotes.length!==expected.length) throw new Error('INVALID_QUOTE');
  const seen=new Set<VehicleId>(); const quoteIds=new Set<string>();
  const quotes=value.quotes.map((quote:unknown):FareQuote=>{
    if(!quote||typeof quote!=='object') throw new Error('INVALID_QUOTE');
    const item=quote as Partial<FareQuote>;
    if(!item.serviceId||!expected.includes(item.serviceId)||seen.has(item.serviceId)||typeof item.quoteId!=='string'||item.quoteId.length<16||item.quoteId.length>4096||quoteIds.has(item.quoteId)||
      !Number.isSafeInteger(item.amount)||item.amount!<=0||item.amount!>10000000000||item.currency!=='VND'||typeof item.expiresAt!=='string'||
      !Number.isFinite(Date.parse(item.expiresAt)))throw new Error('INVALID_QUOTE');
    seen.add(item.serviceId);quoteIds.add(item.quoteId);
    return {quoteId:item.quoteId,serviceId:item.serviceId,amount:item.amount!,currency:'VND',expiresAt:item.expiresAt};
  });
  // Distinct car fares may share one DRIVE route. Price authority remains the protected server quote.
  const minimum='minimumBillableDistanceMeters' in value ? value.minimumBillableDistanceMeters : undefined;
  if(minimum!==undefined && (!Number.isSafeInteger(minimum)||Number(minimum)<0||Number(minimum)>100000)) throw new Error('INVALID_QUOTE');
  return {route,quotes,fareStatus:'available',minimumBillableDistanceMeters:typeof minimum==='number'?minimum:undefined};
}
export function liveQuotes(quotes:FareQuote[], now=Date.now()) {
  return quotes.filter(quote=>Date.parse(quote.expiresAt)>now);
}
