import type {CustomerTrip} from '../trips/trip-client.ts';
import {cancellationActorLabel} from '../trips/trip-cancellation.ts';

const statusCopy:Record<CustomerTrip['status'],[string,string]>={
 scheduled:['Đã đặt lịch','YMo sẽ nhắc trước giờ đón và tự động tìm tài xế khi đến giờ.'],
 'pending-dispatch':['Đang chờ điều phối','Yêu cầu đặt xe đã được ghi nhận.'],
 searching:['Đang tìm tài xế','YMo đang tìm tài xế phù hợp cho chuyến đi.'],
 assigned:['Tài xế đang đến','Tài xế đã nhận chuyến và đang đến điểm đón.'],
 arrived:['Tài xế đã đến','Vui lòng kiểm tra thông tin xe trước khi lên xe.'],
 'in-progress':['Đang di chuyển','Chúc bạn có một chuyến đi an toàn.'],
 completed:['Chuyến đi hoàn tất','Cảm ơn bạn đã đồng hành cùng YMo.'],
 unmatched:['Chưa tìm được tài xế','Hiện chưa có tài xế phù hợp cho chuyến đi.'],
 cancelled:['Đã hủy chuyến','Yêu cầu đặt xe đã được hủy.'],
};
export function scheduleDetailPresentation(trip:CustomerTrip){
 const cancelled=trip.status==='cancelled';
 const [title,description]=statusCopy[trip.status];
 const payment={pending:trip.status==='completed'?'Chưa xác nhận thu tiền':'Thanh toán sau chuyến',
  paid:cancelled?'Đã ghi nhận thu tiền':'Đã thanh toán',failed:'Thanh toán chưa thành công',cancelled:'Đã hủy thanh toán'}[trip.paymentStatus];
 return {title,description,cancelled,payment,actor:cancelled&&trip.cancellation?.actor?cancellationActorLabel[trip.cancellation.actor]:'Chưa có thông tin',
  cancelledAt:cancelled?trip.cancellation?.cancelledAt??null:null,reason:'Chưa được cung cấp'};
}
