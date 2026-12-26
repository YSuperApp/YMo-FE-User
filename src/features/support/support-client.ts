import type { ApiClient } from '../../services/api/client.ts';
import { decodeSupportList, decodeSupportReceipt, guidPattern, normalizeSupportMessage, supportCategories, type SupportInput } from './support-model.ts';

export function createSupportClient(request:ApiClient['request']) {
  return {
    list:(signal?:AbortSignal)=>request('/api/customer/support',{signal,decode:decodeSupportList}),
    submit:(input:SupportInput,signal?:AbortSignal)=>{
      if(!guidPattern.test(input.requestId)||input.tripId!==null&&!guidPattern.test(input.tripId)||!supportCategories.some(c=>c.id===input.category))throw Error('SUPPORT_INVALID');
      const body={requestId:input.requestId,tripId:input.tripId,category:input.category,message:normalizeSupportMessage(input.message)};
      return request('/api/customer/support',{method:'POST',body,signal,decode:value=>{
        const receipt=decodeSupportReceipt(value);
        if(receipt.requestId!==body.requestId||receipt.category!==body.category)throw Error('INVALID_SUPPORT_RECEIPT');
        return receipt;
      }});
    },
  };
}
