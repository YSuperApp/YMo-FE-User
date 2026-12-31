import {ApiError} from '../../services/api/errors.ts';
import type {CustomerRequestInput,CustomerRequestReceipt} from './customer-service-request-client.ts';

export type CustomerRequestDraft=Omit<CustomerRequestInput,'requestId'>;
type Client={submit:(input:CustomerRequestInput,signal?:AbortSignal)=>Promise<CustomerRequestReceipt>;get:(id:string,signal?:AbortSignal)=>Promise<CustomerRequestReceipt>};
type State={busy:boolean;uncertain:boolean;receipt:CustomerRequestReceipt|null;message:string};
export function createRequestSubmission({client,uuid}:{client:Client;uuid:()=>string}){
 let state:State={busy:false,uncertain:false,receipt:null,message:''},pending:CustomerRequestInput|null=null,running=false,disposed=false,scope:AbortController|null=null;
 const listeners=new Set<()=>void>();
 const update=(patch:Partial<State>)=>{if(disposed)return;state={...state,...patch};for(const listener of listeners)listener();};
 async function submit(draft:CustomerRequestDraft){
  if(disposed||running||state.receipt)return;
  running=true;const controller=new AbortController();scope=controller;
  try{if(!pending)pending={...draft,requestId:uuid(),files:draft.files.map(file=>({...file}))};}
  catch{running=false;update({busy:false,uncertain:false,message:'Không tạo được mã gửi. Vui lòng tải lại trang hoặc thử lại.'});return;}
  const input=pending;update({busy:true,message:''});
  try{const receipt=await client.submit(input,controller.signal);if(controller.signal.aborted)return;pending=null;update({receipt,uncertain:false});}
  catch(error){
   if(controller.signal.aborted||disposed)return;
   const known=!(error instanceof ApiError)||error.kind==='configuration'||error.kind==='http'&&[400,401,403,404,409,413,415,422,429].includes(error.status??0);
   if(known){
    pending=null;update({uncertain:false,message:error instanceof ApiError?(error.kind==='configuration'||error.status===403?error.message:error.status===401?'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.':error.status===413?'Tệp đính kèm vượt quá dung lượng cho phép.':error.status===429?'Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau.':error.status===404?'Không tìm thấy chuyến đi của bạn.':error.status===409?'Mã gửi đã được sử dụng. Vui lòng đóng biểu mẫu và thử lại.':'Chưa gửi được yêu cầu. Vui lòng kiểm tra nội dung và tệp đính kèm.'):error instanceof Error?error.message:'Chưa gửi được yêu cầu.'});
   }else{
    try{
     const recovered=await client.get(input.requestId,controller.signal);
     if(recovered.id!==input.requestId||recovered.requestType!==input.requestType||recovered.topic!==input.topic||recovered.tripId!==input.tripId||recovered.attachmentCount!==input.files.length)throw Error('INVALID_SERVICE_REQUEST_RECEIPT');
     if(!controller.signal.aborted){pending=null;update({receipt:recovered,uncertain:false});}
    }catch{if(!controller.signal.aborted)update({uncertain:true,message:'Chưa xác nhận được kết quả gửi. Bấm “Gửi lại yêu cầu” để kiểm tra lại mà không tạo yêu cầu trùng.'});}
   }
  }finally{running=false;if(!controller.signal.aborted)update({busy:false});}
 }
 return {getSnapshot:()=>state,subscribe:(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener);};},submit,activate:()=>{disposed=false;},dispose:()=>{disposed=true;scope?.abort();pending=null;listeners.clear();}};
}
