import { StyleSheet,View } from 'react-native';
import { ActionButton } from '@/components/brand/action-button';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatFare,VehicleOptions,type JourneyDraft } from '../booking/booking-model';
import { formatRouteDistance,formatRouteDuration } from '../routes/route-model';
import { TripSupportButton } from '../support/trip-support-button';
import { CancellationDetails } from '../trips/cancellation-details';
import { TripReceiptCard } from '../trips/trip-receipt-card';
import { historyDate,historyRebookDraft,type HistoryDetail,type HistoryStatus } from './history-model';
import { HistoryStatusBadge,HistoryStops } from './history-trip-card';

export function HistoryTripDetail({detail,onRebook}:{detail:HistoryDetail;onRebook:(draft:JourneyDraft)=>void}){
  const theme=useTheme(),{trip}=detail,draft=historyRebookDraft(detail);
  return <View style={styles.root}>
    <View style={[styles.card,{backgroundColor:theme.surface,borderColor:theme.border}]}>
      <View style={styles.row}><ThemedText type="smallBold">{trip.tripCode}</ThemedText><HistoryStatusBadge status={trip.status as HistoryStatus}/></View>
      <ThemedText themeColor="textSecondary" type="small">{historyDate(trip.createdAt)}</ThemedText>
      <HistoryStops pickup={trip.pickupLabel} destination={trip.destinationLabel}/>
      <View style={[styles.metrics,{borderColor:theme.border}]}>
        <ThemedText type="smallBold">{VehicleOptions.find(v=>v.id===trip.serviceId)?.name}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">{formatRouteDistance(trip.distanceMeters)} · {formatRouteDuration(trip.durationSeconds)} (dự kiến lúc đặt)</ThemedText>
      </View>
      {(!trip.receipt||trip.status!=='completed')&&<>
        <ThemedText type="small" themeColor="textSecondary">{trip.status==='completed'?'Cước chuyến':'Giá dự kiến khi đặt'}</ThemedText>
        <ThemedText style={{fontSize:24,fontWeight:'700',color:theme.primary}}>{formatFare(trip.amount)}</ThemedText>
        <ThemedText type="small">Tiền mặt · {trip.paymentStatus==='paid'?'Đã thanh toán':trip.paymentStatus==='cancelled'?'Đã hủy thanh toán':trip.paymentStatus==='failed'?'Thanh toán chưa thành công':'Chưa xác nhận thu tiền'}</ThemedText>
      </>}
      <CancellationDetails trip={trip}/>
    </View>
    {trip.receipt&&<TripReceiptCard key={trip.id} trip={trip} embedded/>}
    <View style={[styles.card,{borderColor:theme.border,backgroundColor:theme.surface}]}>
      <TripSupportButton trip={trip}/>
      <ActionButton label="Đặt lại chuyến" icon="forward" disabled={!draft} onPress={()=>{if(draft)onRebook(draft);}}/>
      <ThemedText type="small" themeColor="textSecondary">{draft?'Sử dụng điểm đón, điểm đến và loại xe của chuyến trước. Bạn cần xem giá mới và xác nhận lại.':'Chưa có đủ thông tin điểm đón và điểm đến để đặt lại.'}</ThemedText>
    </View>
  </View>;
}
const styles=StyleSheet.create({
  root:{gap:14},card:{borderWidth:1,borderRadius:18,padding:16,gap:12},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:8},
  metrics:{borderTopWidth:1,paddingTop:10,gap:6},
});
