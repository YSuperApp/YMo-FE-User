import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { DetailModal } from '@/components/brand/detail-modal';
import { useTheme } from '@/hooks/use-theme';
import { formatFare, VehicleOptions } from '../booking/booking-model';
import type { CustomerTrip } from './trip-client';
import { canCancelTrip, canStartNewTrip } from './trip-state';
import { TripSupportButton } from '../support/trip-support-button';
import { CancellationDetails } from './cancellation-details';
import { TripTrackingCard } from './trip-tracking-card';
import { TripReceiptCard } from './trip-receipt-card';
import {formatPickupTime} from '../booking/booking-schedule-model';
import {ScheduleReminderOptIn} from '../notifications/customer-notifications';

const statusText:Record<CustomerTrip['status'],[string,string]>={
  scheduled:['Đã lưu lịch đặt xe','YMo sẽ nhắc trước 30 phút và 10 phút, rồi tự động bắt đầu tìm tài xế khi đến giờ.'],
  'pending-dispatch':['Chờ ghép tài xế','Đã lưu yêu cầu đặt xe DEV. Chưa gửi yêu cầu đến tài xế và chưa thu tiền.'],
  searching:['Đang tìm tài xế','Đang tìm tài xế phù hợp với loại xe bạn chọn.'],
  assigned:['Tài xế đang đến đón bạn','Tài xế đã nhận chuyến và đang di chuyển đến điểm đón.'],
  arrived:['Tài xế đã đến','Vui lòng kiểm tra thông tin xe trước khi lên xe.'],
  'in-progress':['Đang di chuyển','Chuyến đi của bạn đang diễn ra.'],
  completed:['Chuyến đi hoàn tất','Bạn có thể đặt chuyến mới.'],
  unmatched:['Chưa tìm được tài xế','Hiện chưa có tài xế phù hợp. Bạn có thể thử lại hoặc đổi loại xe.'],
  cancelled:['Đã hủy chuyến','Yêu cầu đặt xe đã được hủy.'],
};
export function ActiveTripCard({trip,busy,error,onCancel,onRefresh,onRetry}:{trip:CustomerTrip;busy:boolean;error:string;onCancel:()=>void;onRefresh:()=>void;onRetry:()=>void}){
  const theme=useTheme();
  const [confirm,setConfirm]=useState(false);
  const [heading,description]=statusText[trip.status];
  const driver=trip.driver;
  const payment={pending:trip.status==='completed'?'Chưa xác nhận thu tiền':'Thanh toán sau chuyến',paid:'Đã thanh toán',failed:'Thanh toán chưa thành công',cancelled:'Đã hủy thanh toán'}[trip.paymentStatus];
  return <View style={[styles.card,{backgroundColor:theme.surface,borderColor:theme.border}]}>
    <ThemedText type="small" themeColor="primary">Mã chuyến: {trip.tripCode}</ThemedText>
    <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
      {trip.status==='searching'&&<ActivityIndicator color={theme.primary}/>}
      <ThemedText accessibilityRole="header" accessibilityLiveRegion="polite" style={[styles.heading,{flexShrink:1}]}>{heading}</ThemedText>
    </View>
    <ThemedText themeColor="textSecondary">{description}</ThemedText>
    {trip.status==='scheduled'&&trip.scheduledPickupAt&&<View style={styles.scheduled}>
      <ThemedText style={styles.label}>Thời gian đón</ThemedText>
      <ThemedText style={styles.scheduleTime}>{formatPickupTime(trip.scheduledPickupAt)}</ThemedText>
      <ScheduleReminderOptIn />
    </View>}
    {['assigned','arrived','in-progress'].includes(trip.status)&&<TripTrackingCard key={trip.id+':'+(trip.status==='in-progress'?'ride':'pickup')} trip={trip}/>}
    {driver&&['assigned','arrived','in-progress'].includes(trip.status)&&<View style={[styles.driver,{borderColor:theme.border}]}>
      <ThemedText style={styles.label}>Tài xế và phương tiện</ThemedText>
      <ThemedText style={{fontWeight:'700'}}>{driver.name||'Tên chưa cập nhật'}{driver.rating>0?' · '+driver.rating.toFixed(1)+'/5':''}</ThemedText>
      {!!(driver.vehicleBrand||driver.vehicleColor)&&<ThemedText>{[driver.vehicleBrand,driver.vehicleColor].filter(Boolean).join(' · ')}</ThemedText>}
      {!!driver.licensePlate&&<ThemedText style={styles.heading}>{driver.licensePlate}</ThemedText>}
    </View>}
    <ThemedText style={styles.label}>Điểm đón</ThemedText><ThemedText>{trip.pickupLabel}</ThemedText>
    <ThemedText style={styles.label}>Điểm đến</ThemedText><ThemedText>{trip.destinationLabel}</ThemedText>
    <ThemedText>{VehicleOptions.find(v=>v.id===trip.serviceId)?.name} · {(trip.distanceMeters/1000).toFixed(1)} km</ThemedText>
    {trip.status==='completed'&&trip.receipt?<TripReceiptCard trip={trip} embedded/>:<>
      <ThemedText style={[styles.heading,{color:theme.primary}]}>{formatFare(trip.amount)}</ThemedText>
      <ThemedText>Tiền mặt · {payment}</ThemedText>
    </>}
    <CancellationDetails trip={trip}/>
    <TripSupportButton key={trip.id} trip={trip}/>
    {!!error&&<ThemedText accessibilityLiveRegion="polite">{error}</ThemedText>}
    <Pressable accessibilityRole="button" disabled={busy} onPress={onRefresh} style={styles.action}><ThemedText type="linkPrimary">Kiểm tra trạng thái</ThemedText></Pressable>
    {canStartNewTrip(trip)&&<Pressable accessibilityRole="button" disabled={busy} onPress={onRetry} style={[styles.action,{backgroundColor:theme.primary,borderRadius:12}]}><ThemedText style={{color:theme.onPrimary,fontWeight:'700'}}>{trip.status==='unmatched'?'Thử lại hoặc đổi loại xe':'Đặt chuyến mới'}</ThemedText></Pressable>}
    {canCancelTrip(trip)&&<Pressable accessibilityRole="button" disabled={busy} onPress={()=>setConfirm(true)} style={[styles.action,{borderWidth:1,borderRadius:12,borderColor:theme.border}]}><ThemedText style={{fontWeight:'700'}}>{trip.status==='scheduled'?'Hủy lịch':'Hủy chuyến'}</ThemedText></Pressable>}
    <DetailModal visible={confirm&&canCancelTrip(trip)} title="Hủy yêu cầu đặt xe?" onClose={()=>setConfirm(false)}>
      <ThemedText>Bạn chỉ có thể hủy trước khi chuyến bắt đầu. YMo sẽ kiểm tra trạng thái trên máy chủ; yêu cầu hủy không tự động hoàn tiền. Bạn có thể đặt chuyến mới sau khi hủy thành công.</ThemedText>
      <Pressable accessibilityRole="button" disabled={busy} onPress={()=>{setConfirm(false);onCancel();}} style={[styles.action,{backgroundColor:theme.primary,borderRadius:12}]}><ThemedText style={{color:theme.onPrimary,fontWeight:'700'}}>Xác nhận hủy</ThemedText></Pressable>
    </DetailModal>
  </View>;
}
const styles=StyleSheet.create({card:{width:'100%',maxWidth:640,alignSelf:'center',padding:24,borderRadius:24,borderWidth:1,gap:12,marginTop:16},heading:{fontSize:25,fontWeight:'700',lineHeight:32},label:{fontSize:13,fontWeight:'700'},driver:{borderWidth:1,borderRadius:12,padding:12,gap:6},action:{minHeight:48,justifyContent:'center',alignItems:'center'},scheduled:{padding:14,borderRadius:14,backgroundColor:'#EAF4FF',gap:6},scheduleTime:{fontSize:20,lineHeight:28,color:'#0065F5',fontWeight:'700'}});
