import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { randomUUID } from 'expo-crypto';
import { ApiError } from '@/services/api';
import { useSession } from '../session/session-provider';
import type { JourneyDraft } from '../booking/booking-model';
import type { FareQuote } from '../quotes/quote-model';
import { routeRequest } from '../routes/route-model';
import { createTripClient, type BookingInput, type CustomerTrip } from './trip-client';

export function useCustomerBooking(focused:boolean) {
  const {request}=useSession();
  const client=useMemo(()=>createTripClient(request),[request]);
  const [trip,setTrip]=useState<CustomerTrip|null>(null);
  const [ready,setReady]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [uncertain,setUncertain]=useState(false);
  const [cancelled,setCancelled]=useState(false);
  const lock=useRef(false);
  const pending=useRef<BookingInput|null>(null);
  const lifetime=useRef<AbortController|null>(null);
  useEffect(()=>{const scope=new AbortController();lifetime.current=scope;return()=>scope.abort();},[]);
  const refresh=useCallback(async()=>{
    if(lock.current)return;
    lock.current=true;setBusy(true);setError('');
    const signal=lifetime.current?.signal;
    try{
      const active=await client.active(signal);
      if(signal?.aborted)return;
      setTrip(active);setReady(true);
      if(active){pending.current=null;setUncertain(false);}
    }catch{if(!signal?.aborted){setReady(false);setError('Không thể kiểm tra chuyến đang chờ. Vui lòng thử lại.');}}
    finally{lock.current=false;if(!signal?.aborted)setBusy(false);}
  },[client]);
  useEffect(()=>{if(focused)void refresh();},[focused,refresh]);
  async function submit(journey:JourneyDraft,quote:FareQuote|null){
    if(lock.current||!ready||trip)return;
    const route=routeRequest(journey);
    if(!pending.current&&(!route||!quote||Date.parse(quote.expiresAt)<=Date.now()||quote.serviceId!==journey.vehicleId))return;
    if(!pending.current&&quote&&route)pending.current={requestId:randomUUID(),quoteId:quote.quoteId,serviceId:quote.serviceId,route,pickupLabel:journey.pickup.trim(),destinationLabel:journey.destination.trim(),paymentMethod:'cash'};
    const input=pending.current;if(!input)return;
    lock.current=true;setBusy(true);setError('');setCancelled(false);
    const signal=lifetime.current?.signal;
    try{
      const result=await client.create(input,signal);
      if(signal?.aborted)return;
      setTrip(result.status==='cancelled'?null:result);pending.current=null;setUncertain(false);setCancelled(result.status==='cancelled');
    }catch(e){
      if(signal?.aborted)return;
      // Recover a possibly committed write without issuing a second POST or a new request ID.
      try {
        const active=await client.active(signal);
        if(signal?.aborted)return;
        if(active){setTrip(active);pending.current=null;setUncertain(false);return;}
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
    if(lock.current||trip?.status!=='pending-dispatch')return;
    lock.current=true;setBusy(true);setError('');const signal=lifetime.current?.signal;
    try{
      const result=await client.cancel(trip.id,signal);
      if(signal?.aborted)return;
      if(result.status!=='cancelled')throw Error();
      setTrip(null);setCancelled(true);
    }catch{
      if(signal?.aborted)return;
      // A lost cancel response is resolved through the server's authoritative state.
      try{const current=await client.detail(trip.id,signal);if(signal?.aborted)return;
        if(current.status==='cancelled'){setTrip(null);setCancelled(true);return;}setTrip(current);
      }catch{if(signal?.aborted)return;}
      setError('Chưa xác nhận được hủy chuyến. Vui lòng kiểm tra lại.');
    }finally{lock.current=false;if(!signal?.aborted)setBusy(false);}
  }
  return {trip,ready,busy,error,uncertain,cancelled,refresh,submit,cancel};
}
