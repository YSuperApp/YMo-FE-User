import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { canCancelTrip, canStartNewTrip, isPollingTrip, mergeTrip } from './trip-state';
import { randomUUID } from 'expo-crypto';
import { ApiError } from '@/services/api';
import { useSession } from '../session/session-provider';
import type { JourneyDraft } from '../booking/booking-model';
import type { FareQuote } from '../quotes/quote-model';
import { routeRequest } from '../routes/route-model';
import { createTripClient, type BookingInput, type CustomerTrip } from './trip-client';

export function useCustomerBooking(focused:boolean) {
  const {request,startTripFeed}=useSession();
  const client=useMemo(()=>createTripClient(request),[request]);
  const [trip,setTrip]=useState<CustomerTrip|null>(null);
  const [recentTrip,setRecentTrip]=useState<CustomerTrip|null>(null);
  const [ready,setReady]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [uncertain,setUncertain]=useState(false);
  const [cancelled,setCancelled]=useState(false);
  const current=useRef<CustomerTrip|null>(null);
  const lock=useRef(false);
  const pollLock=useRef(false);
  const revision=useRef(0);
  const pending=useRef<BookingInput|null>(null);
  const lifetime=useRef<AbortController|null>(null);
  useEffect(()=>{const scope=new AbortController();lifetime.current=scope;return()=>scope.abort();},[]);
  const apply=useCallback((incoming:CustomerTrip|null)=>{
    const next=incoming?mergeTrip(current.current,incoming):null;
    current.current=next?.status==='cancelled'?null:next;
    setTrip(current.current);
    if(next?.status==='completed')setRecentTrip(next);
    setCancelled(next?.status==='cancelled');
  },[]);
  const refresh=useCallback(async(quiet=false)=>{
    if(lock.current||(quiet&&pollLock.current))return;
    const known=current.current;
    if(quiet&&!known)return;
    if(quiet)pollLock.current=true;
    else{lock.current=true;revision.current++;setBusy(true);}
    const started=revision.current;
    const signal=lifetime.current?.signal;
    const superseded=()=>signal?.aborted||revision.current!==started||(quiet&&current.current?.id!==known?.id);
    try{
      const active=known?await client.detail(known.id,signal):await client.active(signal);
      if(superseded())return;
      apply(active);setReady(true);setError('');
      if(active){pending.current=null;setUncertain(false);}
      else if(!quiet){
        // Receipt recovery is independent of the active booking check. Older servers may not expose it.
        try{
          const latest=await client.latestCompleted(signal);
          if(!superseded())setRecentTrip(latest);
        }catch{} // no receipt is preferable to blocking a new booking
      }
    }catch{if(!superseded()){if(!current.current)setReady(false);setError('Không thể cập nhật trạng thái chuyến. Vui lòng thử lại.');}}
    finally{if(quiet)pollLock.current=false;else{lock.current=false;if(!signal?.aborted)setBusy(false);}}
  },[client,apply]);
  useEffect(()=>{if(!focused)return;const timer=setTimeout(()=>void refresh(),0);return()=>clearTimeout(timer);},[focused,refresh]);
  const polling=!!trip&&isPollingTrip(trip);
  const tripId=trip?.id;
  useEffect(()=>{
    if(!focused||!polling||!tripId)return;
    // SignalR accelerates state changes; polling also recovers missed events and fetches fresh GPS.
    let stopFeed:(()=>void)|undefined;
    const connect=()=>{if(!stopFeed)stopFeed=startTripFeed(tripId,()=>void refresh(true));};
    const disconnect=()=>{stopFeed?.();stopFeed=undefined;};
    if(AppState.currentState==='active')connect();
    const timer=setInterval(()=>{if(AppState.currentState==='active')void refresh(true);},3000);
    const listener=AppState.addEventListener('change',state=>{
      if(state==='active'){connect();void refresh(true);}else disconnect();
    });
    return()=>{clearInterval(timer);listener.remove();disconnect();};
  },[focused,polling,tripId,refresh,startTripFeed]);
  async function submit(journey:JourneyDraft,quote:FareQuote|null,scheduledPickupAt?:string|null){
    if(lock.current||!ready||trip)return;
    const route=routeRequest(journey);
    if(!pending.current&&(!route||!quote||Date.parse(quote.expiresAt)<=Date.now()||quote.serviceId!==journey.vehicleId))return;
    if(!pending.current&&scheduledPickupAt&&(Date.parse(scheduledPickupAt)<=Date.now()||!Number.isFinite(Date.parse(scheduledPickupAt)))) {
      setError('Giờ đón đã qua. Vui lòng chọn lại thời gian.');return;
    }
    if(!pending.current&&quote&&route)pending.current={requestId:randomUUID(),quoteId:quote.quoteId,serviceId:quote.serviceId,route,pickupLabel:journey.pickup.trim(),destinationLabel:journey.destination.trim(),paymentMethod:'cash',...(scheduledPickupAt?{scheduledPickupAt}:{})};
    const input=pending.current;if(!input)return;
    lock.current=true;revision.current++;setBusy(true);setError('');setCancelled(false);
    const signal=lifetime.current?.signal;
    try{
      const result=await client.create(input,signal);
      if(signal?.aborted)return;
      apply(result);pending.current=null;setUncertain(false);
    }catch(e){
      if(signal?.aborted)return;
      // Recover a possibly committed write without issuing a second POST or a new request ID.
      try {
        const active=await client.active(signal);
        if(signal?.aborted)return;
        if(active){apply(active);pending.current=null;setUncertain(false);return;}
        if(e instanceof ApiError&&[400,401,403,404,409,503].includes(e.status??0)){
          pending.current=null;setUncertain(false);
          setError(e.status===503?'Đặt xe DEV chưa sẵn sàng.':'Yêu cầu không hợp lệ hoặc báo giá hết hạn. Hãy tính lại giá.');
          return;
        }
      }catch{if(signal?.aborted)return;}
      setUncertain(true);setError('Chưa xác nhận được kết quả. Thử lại với cùng mã yêu cầu để tránh đặt trùng.');
    }finally{lock.current=false;if(!signal?.aborted)setBusy(false);}
  }
  async function cancel(){
    if(lock.current||!trip||!canCancelTrip(trip))return;
    lock.current=true;revision.current++;setBusy(true);setError('');const signal=lifetime.current?.signal;
    try{
      const result=await client.cancel(trip.id,signal);
      if(signal?.aborted)return;
      if(result.status!=='cancelled')throw Error();
      apply(result);
    }catch{
      if(signal?.aborted)return;
      // A lost cancel response is resolved through the server's authoritative state.
      try{const current=await client.detail(trip.id,signal);if(signal?.aborted)return;
        if(current.status==='cancelled'){apply(current);return;}apply(current);
      }catch{if(signal?.aborted)return;}
      setError('Chưa xác nhận được hủy chuyến. Vui lòng kiểm tra lại.');
    }finally{lock.current=false;if(!signal?.aborted)setBusy(false);}
  }
  function retry(){
    if(lock.current||!current.current||!canStartNewTrip(current.current))return;
    revision.current++;apply(null);pending.current=null;setUncertain(false);setError('');
  }
  return {trip,recentTrip,ready,busy,error,uncertain,cancelled,refresh,submit,cancel,retry};
}
