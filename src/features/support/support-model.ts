export const supportCategories = [
  {id:'trip', label:'Chuyến đi / hủy chuyến'},
  {id:'payment', label:'Thanh toán / biên nhận'},
  {id:'technical', label:'Lỗi kỹ thuật'},
  {id:'feedback', label:'Góp ý khác'},
] as const;
export type SupportCategory = typeof supportCategories[number]['id'];
export type SupportInput = {requestId:string; tripId:string|null; category:SupportCategory; message:string};
export type SupportReceipt = {requestId:string; category:SupportCategory; createdAt:string};
export const guidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const category=(x:unknown):x is SupportCategory=>supportCategories.some(c=>c.id===x);
export function normalizeSupportMessage(message:string):string {
  const text=message.trim();
  if(message.length>1000||text.length<5||/[\u0000-\u0009\u000b\u000c\u000e-\u001f\u007f-\u009f\p{Cf}]/u.test(message))throw Error('SUPPORT_INVALID');
  return text;
}
export function decodeSupportReceipt(value:unknown):SupportReceipt {
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('INVALID_SUPPORT_RECEIPT');
  const r=value as Record<string,unknown>;
  if(typeof r.requestId!=='string'||!guidPattern.test(r.requestId)||!category(r.category)||typeof r.createdAt!=='string'||!Number.isFinite(Date.parse(r.createdAt)))throw Error('INVALID_SUPPORT_RECEIPT');
  return {requestId:r.requestId,category:r.category,createdAt:r.createdAt};
}
export function decodeSupportList(value:unknown):SupportReceipt[] {
  if(!Array.isArray(value)||value.length>20)throw Error('INVALID_SUPPORT_LIST');
  const rows=value.map(decodeSupportReceipt);
  if(new Set(rows.map(r=>r.requestId)).size!==rows.length)throw Error('INVALID_SUPPORT_LIST');
  return rows;
}
export const supportCategoryLabel=(id:SupportCategory)=>supportCategories.find(c=>c.id===id)!.label;
