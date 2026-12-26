import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { randomUUID } from 'expo-crypto';
import { ApiError } from '@/services/api/errors';
import { useSession } from '../session/session-provider';
import { createSupportClient } from './support-client';
import { normalizeSupportMessage, type SupportCategory, type SupportInput, type SupportReceipt } from './support-model';

export function useSupport(tripId:string|null) {
  const {request}=useSession(), client=useMemo(()=>createSupportClient(request),[request]);
  const [receipts,setReceipts]=useState<SupportReceipt[]>([]);
  const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const [receipt,setReceipt]=useState<SupportReceipt|null>(null),[uncertain,setUncertain]=useState(false);
  const pending=useRef<SupportInput|null>(null),running=useRef(false),scope=useRef<AbortController|null>(null);
  const refresh=useCallback(async()=>{
    if(running.current)return;
    const controller=new AbortController();scope.current=controller;running.current=true;setBusy(true);setMessage('');
    try {
      const rows=await client.list(controller.signal);
      if(controller.signal.aborted)return;
      setReceipts(rows);setReady(true);
      const recovered=rows.find(r=>r.requestId===pending.current?.requestId);
      if(recovered){pending.current=null;setUncertain(false);setReceipt(recovered);}
    }catch(e){
      if(!controller.signal.aborted){setReady(false);setMessage(e instanceof ApiError&&e.status===503?'Hỗ trợ chưa được bật trên môi trường này.':'Không tải được phản hồi. Vui lòng thử lại.');}
    }finally{running.current=false;if(!controller.signal.aborted)setBusy(false);}
  },[client]);
  useEffect(()=>{const timer=setTimeout(()=>void refresh(),0);return()=>{clearTimeout(timer);scope.current?.abort();};},[refresh]);
  async function submit(category:SupportCategory, text:string){
    if(running.current||!ready)return;
    if(!pending.current){
      try{pending.current={requestId:randomUUID(),tripId,category,message:normalizeSupportMessage(text)};}
      catch{setMessage('Nhập nội dung từ 5 đến 1.000 ký tự hợp lệ.');return;}
    }
    const controller=new AbortController();scope.current=controller;running.current=true;setBusy(true);setMessage('');
    try {
      const saved=await client.submit(pending.current,controller.signal);
      if(controller.signal.aborted)return;
      pending.current=null;setUncertain(false);setReceipt(saved);
      setReceipts(rows=>[saved,...rows.filter(r=>r.requestId!==saved.requestId)].slice(0,20));
    }catch(e){
      if(controller.signal.aborted)return;
      if(e instanceof ApiError&&[400,401,403,404,409,429,503].includes(e.status??0)&&!uncertain){
        pending.current=null;
        setMessage(e.status===503?'Hỗ trợ chưa được bật trên môi trường này.':e.status===429?'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.':
          e.status===404?'Không tìm thấy chuyến đi của bạn.': 'Chưa gửi được phản hồi. Vui lòng kiểm tra nội dung và phiên đăng nhập.');
      }else{
        setUncertain(true);setMessage('Chưa xác nhận được phản hồi. Kiểm tra danh sách hoặc gửi lại cùng mã để tránh tạo trùng.');
      }
    }finally{running.current=false;if(!controller.signal.aborted)setBusy(false);}
  }
  return {receipts,ready,busy,message,receipt,uncertain,refresh,submit,newReport:()=>{setReceipt(null);setMessage('');}};
}
