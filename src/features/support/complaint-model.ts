import {normalizeSupportMessage,type SupportCategory} from './support-model.ts';

export const complaintTopics = [
  {id:'trip',label:'Chuyến đi / Hủy chuyến',icon:'car',category:'trip'},
  {id:'payment',label:'Thanh toán / Biên nhận',icon:'wallet',category:'payment'},
  {id:'technical',label:'Lỗi kỹ thuật (ứng dụng)',icon:'alert',category:'technical'},
  {id:'driver',label:'Tài xế (thái độ, hành vi)',icon:'person',category:'trip'},
  {id:'route',label:'Địa điểm / Lộ trình',icon:'pin',category:'trip'},
  {id:'belongings',label:'Vật dụng thất lạc',icon:'bag',category:'trip'},
  {id:'safety',label:'An toàn trong chuyến đi',icon:'shield',category:'trip'},
  {id:'other',label:'Góp ý khác',icon:'more',category:'feedback'},
] as const;
export type ComplaintTopic = typeof complaintTopics[number]['id'];
export const tripHelpTopics = [
  {id:'booking-help',label:'Đặt xe / Đổi hoặc hủy chuyến',icon:'car',category:'trip'},
  {id:'pickup-help',label:'Hỗ trợ điểm đón / Điểm đến',icon:'pin',category:'trip'},
  {id:'driver-contact',label:'Liên hệ tài xế',icon:'person',category:'trip'},
  {id:'payment-help',label:'Hướng dẫn thanh toán',icon:'wallet',category:'payment'},
  {id:'receipt-help',label:'Tra cứu cước phí / Biên nhận',icon:'receipt',category:'payment'},
  {id:'lost-item-help',label:'Tìm đồ để quên trên xe',icon:'bag',category:'trip'},
  {id:'app-help',label:'Hướng dẫn sử dụng ứng dụng',icon:'info',category:'technical'},
  {id:'other-help',label:'Hỗ trợ khác',icon:'support',category:'feedback'},
] as const;
export type TripHelpTopic = typeof tripHelpTopics[number]['id'];
export type TripRequestMode = 'complaint'|'support';
function normalizeRequestContent(text:string){const content=normalizeSupportMessage(text);if(Array.from(content).length<5)throw Error('Nhập ít nhất 5 ký tự nội dung.');return content;}
export function prepareTripHelp(id:unknown,text:string):{topic:TripHelpTopic;category:SupportCategory;message:string}{
  const topic=tripHelpTopics.find(item=>item.id===id);
  if(!topic)throw Error('SUPPORT_TOPIC_REQUIRED');
  return {topic:topic.id,category:topic.category,message:normalizeRequestContent(text)};
}
function topicFor(id:unknown){
  const topic=complaintTopics.find(item=>item.id===id);
  if(!topic)throw Error('COMPLAINT_TOPIC_REQUIRED');
  return topic;
}
export const complaintContentLimit=1000;
export function prepareComplaint(id:unknown,text:string):{topic:ComplaintTopic;category:SupportCategory;message:string}{
  const topic=topicFor(id),message=normalizeRequestContent(text);
  return {topic:topic.id,category:topic.category,message};
}

export const complaintFileLimit=10*1024*1024;
export function validateComplaintAttachments(files:readonly {name:string;mimeType?:string;size?:number}[]){
  if(files.length>3)throw Error('Bạn có thể thêm tối đa 3 tệp.');
  for(const file of files){
    const validType=(file.mimeType==='image/jpeg'&&/\.jpe?g$/i.test(file.name))||
      (file.mimeType==='image/png'&&/\.png$/i.test(file.name))||
      (file.mimeType==='video/mp4'&&/\.mp4$/i.test(file.name));
    if(!validType)throw Error('Vui lòng chọn ảnh JPG, PNG hoặc video MP4.');
    if(!file.size||file.size>complaintFileLimit)throw Error('Mỗi tệp phải có nội dung và không vượt quá 10 MB.');
  }
}
