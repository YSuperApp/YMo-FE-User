import { StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatFare, VehicleOptions } from '../booking/booking-model';
import type { CustomerTrip } from './trip-client';
import { TripRatingCard } from './trip-rating-card';

const dateLabel=(iso:string)=>new Date(iso).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});

export function TripReceiptCard({trip,embedded=false,showRating=true}:{trip:CustomerTrip;embedded?:boolean;showRating?:boolean}){
  const theme=useTheme();
  const receipt=trip.receipt;
  if(trip.status!=='completed'||!receipt)return null;
  const paid=trip.paymentStatus==='paid'&&receipt.paidAt!==null;
  return <View nativeID="ymo-trip-receipt" style={[styles.card,{backgroundColor:theme.surface,borderColor:theme.border},embedded&&styles.embedded]}>
    <ThemedText accessibilityRole="header" style={styles.heading}>{embedded?'Biên nhận cước chuyến':'Biên nhận chuyến gần nhất'}</ThemedText>
    <ThemedText type="small" themeColor="textSecondary">Mã chuyến: {trip.tripCode}</ThemedText>
    {!embedded&&<><ThemedText>{trip.pickupLabel} → {trip.destinationLabel}</ThemedText>
      <ThemedText>{VehicleOptions.find(v=>v.id===trip.serviceId)?.name} · {(trip.distanceMeters/1000).toFixed(1)} km</ThemedText></>}
    <ThemedText>Hoàn thành: {dateLabel(receipt.completedAt)}</ThemedText>
    {receipt.driver?.name&&<ThemedText>Tài xế: {receipt.driver.name}</ThemedText>}
    <View style={[styles.total,{borderColor:theme.border}]}>
      <ThemedText style={{fontWeight:'700'}}>Tổng cước</ThemedText>
      <ThemedText style={[styles.heading,{color:theme.primary}]}>{formatFare(trip.amount)}</ThemedText>
    </View>
    <ThemedText style={{fontWeight:'700'}}>Tiền mặt · {paid?'Đã thanh toán':'Chưa xác nhận thu tiền'}</ThemedText>
    {paid&&receipt.paidAt&&<ThemedText type="small" themeColor="textSecondary">Xác nhận thu tiền: {dateLabel(receipt.paidAt)}</ThemedText>}
    <ThemedText type="small" themeColor="textSecondary">Biên nhận thông tin cước chuyến, không phải hóa đơn thuế.</ThemedText>
    {showRating&&paid&&(receipt.canRate||receipt.rating)&&<TripRatingCard key={trip.id} tripId={trip.id} canRate={receipt.canRate===true} rating={receipt.rating}/>}
  </View>;
}

const styles=StyleSheet.create({
  card:{width:'100%',maxWidth:640,alignSelf:'center',borderRadius:16,borderWidth:1,padding:16,gap:8,marginTop:16},
  embedded:{marginTop:0,alignSelf:'stretch'},
  heading:{fontSize:19,fontWeight:'700'},
  total:{borderTopWidth:1,paddingTop:10,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12},
});
