import type {ApiClient} from '../../services/api/client.ts';
import {guidPattern} from './support-model.ts';
import {prepareComplaint,prepareTripHelp,validateComplaintAttachments,type ComplaintTopic,type TripHelpTopic,type TripRequestMode} from './complaint-model.ts';

export type RequestFile={uri:string;name:string;mimeType?:string;size?:number;file?:Blob};
export type CustomerRequestInput={requestId:string;requestType:TripRequestMode;tripId:string|null;topic:ComplaintTopic|TripHelpTopic;content:string;files:RequestFile[]};
export type CustomerRequestReceipt={id:string;requestType:TripRequestMode;topic:string;tripId:string|null;status:'pending'|'processing'|'resolved'|'rejected';attachmentCount:number;createdAt:string};
export function appendRequestFile(form:FormData,file:RequestFile){
 if(file.file){form.append('files',file.file,file.name);return;}
 if(!/^(file|content):\/\//.test(file.uri))throw Error('Không đọc được tệp đã chọn. Vui lòng chọn lại.');
 form.append('files',{uri:file.uri,name:file.name,type:file.mimeType} as unknown as Blob);
}
function decodeReceipt(value:unknown):CustomerRequestReceipt{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('INVALID_SERVICE_REQUEST_RECEIPT');
 const row=value as Record<string,unknown>;
 if(typeof row.id!=='string'||!guidPattern.test(row.id)||!['support','complaint'].includes(String(row.requestType))||typeof row.topic!=='string'||row.tripId!==null&&(typeof row.tripId!=='string'||!guidPattern.test(row.tripId))||!['pending','processing','resolved','rejected'].includes(String(row.status))||typeof row.attachmentCount!=='number'||!Number.isInteger(row.attachmentCount)||row.attachmentCount<0||row.attachmentCount>3||typeof row.createdAt!=='string'||!Number.isFinite(Date.parse(row.createdAt)))throw Error('INVALID_SERVICE_REQUEST_RECEIPT');
 return {id:row.id,requestType:row.requestType as TripRequestMode,topic:row.topic,tripId:row.tripId as string|null,status:row.status as CustomerRequestReceipt['status'],attachmentCount:row.attachmentCount,createdAt:row.createdAt};
}
export function createCustomerServiceRequestClient(request:ApiClient['request']){
 return {
  submit:(input:CustomerRequestInput,signal?:AbortSignal)=>{
   if(!guidPattern.test(input.requestId)||input.tripId!==null&&!guidPattern.test(input.tripId)||!['support','complaint'].includes(input.requestType))throw Error('Thông tin chuyến đi không hợp lệ.');
   const draft=(input.requestType==='support'?prepareTripHelp:prepareComplaint)(input.topic,input.content);validateComplaintAttachments(input.files);
   const body=new FormData();body.append('requestId',input.requestId);body.append('requestType',input.requestType);if(input.tripId)body.append('tripId',input.tripId);body.append('topic',draft.topic);body.append('content',draft.message);body.append('attachmentCount',String(input.files.length));for(const file of input.files)appendRequestFile(body,file);
   return request('/api/customer/service-requests',{method:'POST',body,timeoutMs:60000,signal,decode:value=>{
    const receipt=decodeReceipt(value);if(receipt.id!==input.requestId||receipt.requestType!==input.requestType||receipt.topic!==input.topic||receipt.tripId!==input.tripId||receipt.attachmentCount!==input.files.length)throw Error('INVALID_SERVICE_REQUEST_RECEIPT');return receipt;
   }});
  },
  get:(id:string,signal?:AbortSignal)=>{if(!guidPattern.test(id))throw Error('INVALID_SERVICE_REQUEST_ID');return request(`/api/customer/service-requests/${id}`,{signal,decode:value=>{const receipt=decodeReceipt(value);if(receipt.id!==id)throw Error('INVALID_SERVICE_REQUEST_RECEIPT');return receipt;}});},
 };
}
