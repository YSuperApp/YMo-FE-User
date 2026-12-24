import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { DetailModal } from '@/components/brand/detail-modal';
import { useTheme } from '@/hooks/use-theme';
import { formatFare, VehicleOptions } from '../booking/booking-model';
import type { CustomerTrip } from './trip-client';

export function ActiveTripCard({trip,busy,error,onCancel,onRefresh}:{trip:CustomerTrip;busy:boolean;error:string;onCancel:()=>void;onRefresh:()=>void}){
  const theme=useTheme();
  const [confirm,setConfirm]=useState(false);
  return <View style={[styles.card,{backgroundColor:theme.surface,borderColor:theme.border}]}>
    <ThemedText type="small" themeColor="primary">Mã chuyến: {trip.tripCode}</ThemedText>
    <ThemedText accessibilityRole="header" style={styles.heading}>{trip.status==='pending-dispatch'?'Chờ ghép tài xế':'Chuyến đang hoạt động'}</ThemedText>
    <ThemedText themeColor="textSecondary">Đã lưu yêu cầu đặt xe DEV. Chưa gửi yêu cầu đến tài xế và chưa thu tiền.</ThemedText>
    <ThemedText style={styles.label}>Điểm đón</ThemedText><ThemedText>{trip.pickupLabel}</ThemedText>
    <ThemedText style={styles.label}>Điểm đến</ThemedText><ThemedText>{trip.destinationLabel}</ThemedText>
    <ThemedText>{VehicleOptions.find(v=>v.id===trip.serviceId)?.name} · {(trip.distanceMeters/1000).toFixed(1)} km</ThemedText>
    <ThemedText style={[styles.heading,{color:theme.primary}]}>{formatFare(trip.amount)}</ThemedText>
    <ThemedText>Tiền mặt · Chưa thanh toán</ThemedText>
    {!!error&&<ThemedText accessibilityLiveRegion="polite">{error}</ThemedText>}
    <Pressable accessibilityRole="button" disabled={busy} onPress={onRefresh} style={styles.action}><ThemedText type="linkPrimary">Kiểm tra trạng thái</ThemedText></Pressable>
    {trip.status==='pending-dispatch'&&<Pressable accessibilityRole="button" disabled={busy} onPress={()=>setConfirm(true)} style={[styles.action,{borderWidth:1,borderRadius:12,borderColor:theme.border}]}><ThemedText style={{fontWeight:'700'}}>Hủy chuyến</ThemedText></Pressable>}
    <DetailModal visible={confirm} title="Hủy yêu cầu đặt xe?" onClose={()=>setConfirm(false)}>
      <ThemedText>Yêu cầu đang chờ sẽ bị hủy. Bạn có thể đặt chuyến mới sau đó.</ThemedText>
      <Pressable accessibilityRole="button" disabled={busy} onPress={()=>{setConfirm(false);onCancel();}} style={[styles.action,{backgroundColor:theme.primary,borderRadius:12}]}><ThemedText style={{color:theme.onPrimary,fontWeight:'700'}}>Xác nhận hủy</ThemedText></Pressable>
    </DetailModal>
  </View>;
}
const styles=StyleSheet.create({card:{width:'100%',maxWidth:640,alignSelf:'center',padding:24,borderRadius:24,borderWidth:1,gap:12,marginTop:16},heading:{fontSize:25,fontWeight:'700',lineHeight:32},label:{fontSize:13,fontWeight:'700'},action:{minHeight:48,justifyContent:'center',alignItems:'center'}});
