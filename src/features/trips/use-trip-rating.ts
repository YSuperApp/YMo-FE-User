import { useEffect, useMemo, useRef, useState } from 'react';
import { ApiError } from '@/services/api';
import { useSession } from '../session/session-provider';
import { createTripClient } from './trip-client';
import { ratingInput, type TripRating } from './rating-model';

export function useTripRating(tripId:string,existing:TripRating|null|undefined,canRate:boolean) {
  const {request,state}=useSession();
  const client=useMemo(()=>createTripClient(request),[request]);
  const [saved,setSaved]=useState<TripRating|null>(null);
  const [stars,setStars]=useState(0);
  const [comment,setComment]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const controller=useRef<AbortController|null>(null),lock=useRef(false);
  useEffect(()=>{const scope=new AbortController();controller.current=scope;return()=>scope.abort();},[]);
  const rating=existing??saved;
  const input=ratingInput(stars,comment);
  const allowed=state.status==='active'&&canRate&&!rating;
  async function submit(){
    if(!allowed||!input||lock.current)return;
    const signal=controller.current?.signal;
    if(!signal||signal.aborted)return;
    lock.current=true;setBusy(true);setError('');
    try{
      const response=await client.rate(tripId,input,signal);
      if(!signal.aborted)setSaved(response);
    }catch(e){
      if(signal.aborted)return;
      // A response can be lost or a second device may already have rated. Read canonical receipt before offering retry.
      if(!(e instanceof ApiError)||[undefined,409,500,502,503,504].includes(e.status)){
        try{
          const recovered=await client.detail(tripId,signal);
          if(recovered.receipt?.rating&&!signal.aborted){setSaved(recovered.receipt.rating);return;}
        }catch{}
      }
      if(!signal.aborted)setError(e instanceof ApiError&&e.status===401?'Phiên đăng nhập đã hết hạn.':e instanceof ApiError&&e.status===409?'Không thể gửi đánh giá. Vui lòng làm mới biên nhận và thử lại.':'Chưa gửi được đánh giá. Vui lòng thử lại.');
    }finally{lock.current=false;if(!signal.aborted)setBusy(false);}
  }
  return {rating,stars,setStars,comment,setComment,busy,error,allowed,canSubmit:allowed&&!!input&&!busy,submit};
}
