import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import type { CustomerTrip } from './trip-client';
import { cancellationActorLabel } from './trip-cancellation';

export function CancellationDetails({trip}:{trip:CustomerTrip}){
  if(trip.status!=='cancelled')return null;
  return <View style={{gap:6}}>
    <ThemedText type="smallBold">Thông tin hủy chuyến</ThemedText>
    <ThemedText type="small">Người thực hiện: {trip.cancellation?.actor?cancellationActorLabel[trip.cancellation.actor]:'Chưa có thông tin'}</ThemedText>
    <ThemedText type="small">Thời điểm: {trip.cancellation?.cancelledAt?new Date(trip.cancellation.cancelledAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'Chưa có thông tin'}</ThemedText>
    <ThemedText type="small">Trạng thái tiền mặt: {trip.paymentStatus==='cancelled'?'Đã hủy thanh toán':trip.paymentStatus==='paid'?'Đã ghi nhận thu tiền':trip.paymentStatus==='failed'?'Thanh toán chưa thành công':'Chưa xác nhận thu tiền'}.</ThemedText>
    <ThemedText type="small" themeColor="textSecondary">Nếu có thắc mắc về khoản tiền thực tế, gửi phản hồi hỗ trợ; không suy diễn rằng đã hoàn tiền.</ThemedText>
  </View>;
}
