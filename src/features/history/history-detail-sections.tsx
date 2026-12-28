import type {ReactNode} from 'react';
import {StyleSheet,View} from 'react-native';
import {AppIcon,type AppIconName} from '@/components/brand/app-icon';
import {ThemedText as Text} from '@/components/themed-text';
import {formatFare,VehicleOptions} from '../booking/booking-model';
import {formatRouteDistance,formatRouteDuration} from '../routes/route-model';
import type {CustomerTrip} from '../trips/trip-client';
import {detailTimestamp,historyDetailPresentation} from './history-detail-model';
import {HistoryDriverAvatar} from './history-driver-avatar';

export function DetailSectionTitle({icon,children}:{icon:AppIconName;children:ReactNode}){
  return <View style={s.heading}><AppIcon name={icon} color="#0065FF" size={20}/><Text accessibilityRole="header" aria-level={2} style={s.headingText}>{children}</Text></View>;
}
export function DetailRow({icon,label,value,color,border=true}:{icon?:AppIconName;label:string;value:string;color?:string;border?:boolean}){
  return <View style={[s.row,border&&s.rowBorder]}>{icon&&<AppIcon name={icon} size={17} color="#344D73"/>}<Text style={s.rowLabel}>{label}</Text><Text style={[s.rowValue,color?{color}:undefined]}>{value}</Text></View>;
}
export function DetailIdentity({trip}:{trip:CustomerTrip}){
  const model=historyDetailPresentation(trip);
  return <View nativeID="ymo-history-detail-identity" style={s.identity}>
    <View style={s.vehicleBadge}><AppIcon name={trip.serviceId==='motorbike'?'bike':'car'} color="#0065FF" size={32}/></View>
    <View style={s.identityCopy}><Text style={s.tripCode}>{trip.tripCode}</Text><Text style={s.timestamp}>{detailTimestamp(trip.createdAt)}</Text></View>
    <View style={[s.badge,{backgroundColor:model.statusBackground}]}><AppIcon name={model.completed?'check':model.cancelled?'cancel':'info'} size={14} color={model.statusColor}/><Text style={[s.badgeText,{color:model.statusColor}]}>{model.statusLabel}</Text></View>
  </View>;
}
export function DetailStops({trip}:{trip:CustomerTrip}){
  return <View style={s.section}><DetailSectionTitle icon="bike">Điểm đi &amp; điểm đến</DetailSectionTitle>
    <View style={s.stop}><View style={s.marker}><AppIcon name="pin" color="#0065FF" size={23}/><View style={s.connector}/></View><View style={s.stopCopy}><Text style={s.stopLabel}>Điểm đón</Text><Text style={s.address}>{trip.pickupLabel}</Text></View></View>
    <View style={s.stop}><View style={s.marker}><AppIcon name="pin" color="#FF3C53" size={23}/></View><View style={s.stopCopy}><Text style={s.stopLabel}>Điểm đến</Text><Text style={s.address}>{trip.destinationLabel}</Text></View></View>
  </View>;
}
export function DetailTripInfo({trip}:{trip:CustomerTrip}){
  const model=historyDetailPresentation(trip);
  return <View style={s.section}><DetailSectionTitle icon="info">Thông tin chuyến đi</DetailSectionTitle>
    <View><DetailRow icon={trip.serviceId==='motorbike'?'bike':'car'} label="Loại xe" value={VehicleOptions.find(vehicle=>vehicle.id===trip.serviceId)!.name}/>
      <DetailRow icon="road" label="Quãng đường" value={formatRouteDistance(trip.distanceMeters)}/>
      <DetailRow icon="clock" label="Thời gian dự kiến" value={formatRouteDuration(trip.durationSeconds)}/>
      <DetailRow icon="calendar" label="Thời gian đặt" value={detailTimestamp(trip.createdAt)}/>
      {model.completed&&<DetailRow icon="clock" label="Thời gian hoàn thành" value={detailTimestamp(model.completedAt)} border={false}/>}
    </View>
  </View>;
}
export function DetailCancellation({trip}:{trip:CustomerTrip}){
  const model=historyDetailPresentation(trip);
  return <View style={s.section}><DetailSectionTitle icon="cancel">Thông tin hủy chuyến</DetailSectionTitle>
    <View><DetailRow icon="person" label="Người thực hiện" value={model.cancellationActor??'Chưa có thông tin'}/>
      <DetailRow icon="clock" label="Thời điểm hủy" value={detailTimestamp(model.cancelledAt)}/>
      <DetailRow icon="document" label="Lý do hủy" value="Chưa được cung cấp" border={false}/>
    </View>
  </View>;
}
export function DetailPayment({trip}:{trip:CustomerTrip}){
  const model=historyDetailPresentation(trip);
  return <View nativeID="ymo-history-detail-payment" style={s.section}><DetailSectionTitle icon="wallet">{model.completed?'Chi tiết thanh toán':'Thanh toán'}</DetailSectionTitle>
    <View><DetailRow label={model.completed?'Cước phí':'Giá cước dự kiến'} value={formatFare(trip.amount)}/>
      {model.completed&&<View style={s.total}><Text style={s.totalLabel}>Tổng cước</Text><Text style={s.totalAmount}>{formatFare(trip.amount)}</Text></View>}
      <DetailRow label="Phương thức thanh toán" value="Tiền mặt"/>
      <DetailRow label="Trạng thái thanh toán" value={model.paymentLabel} color={model.paid?'#07833E':trip.paymentStatus==='cancelled'||trip.paymentStatus==='failed'?'#E33E46':'#657B99'} border={false}/>
    </View>
  </View>;
}
export function DetailDriver({trip}:{trip:CustomerTrip}){
  const driver=historyDetailPresentation(trip).driver;
  return <View style={s.section}><DetailSectionTitle icon="info">Thông tin tài xế</DetailSectionTitle>
    <View style={s.driver}><HistoryDriverAvatar tripId={trip.id} driver={driver}/>
      <View style={s.driverCopy}><Text style={s.driverName}>{driver?.name??'Chưa có thông tin tài xế'}</Text>{driver&&<Text style={s.driverVehicle}>{[driver.vehicleBrand,driver.vehicleColor,driver.licensePlate].filter(Boolean).join(' · ')||'Chưa có thông tin phương tiện'}</Text>}</View>
    </View>
  </View>;
}
export function DetailNotice({trip}:{trip:CustomerTrip}){
  const model=historyDetailPresentation(trip);
  const text=model.completed?'Chuyến đi đã hoàn thành. Cảm ơn bạn đã sử dụng dịch vụ YMo!':model.cancelled?'Bạn cần kiểm tra khoản thu hoặc hoàn tiền? Hãy gửi phản hồi qua mục Hỗ trợ chuyến đi.':'Chuyến đi đã kết thúc vì chưa tìm được tài xế. Bạn có thể đặt lại chuyến.';
  return <View style={[s.notice,{backgroundColor:model.completed?'#DFF8E8':'#E6F2FF'}]}><AppIcon name={model.completed?'check':'info'} size={model.completed?22:17} color={model.completed?'#089B39':'#0075FF'}/><Text style={s.noticeText}>{text}</Text></View>;
}
const s=StyleSheet.create({
  section:{gap:10},heading:{flexDirection:'row',alignItems:'center',gap:8},headingText:{fontSize:14,lineHeight:21,fontWeight:'800',color:'#142441',flexShrink:1},
  row:{minHeight:32,flexDirection:'row',alignItems:'center',gap:7,paddingVertical:5},rowBorder:{borderBottomWidth:1,borderColor:'#E4ECF8'},rowLabel:{flex:1,fontSize:12,lineHeight:18,color:'#344966'},rowValue:{flex:1.12,minWidth:0,fontSize:12,lineHeight:18,fontWeight:'700',textAlign:'right',color:'#142441'},
  identity:{flexDirection:'row',alignItems:'center',gap:9,backgroundColor:'#F0F6FF',padding:12,borderRadius:12},vehicleBadge:{width:42,height:42,borderRadius:10,backgroundColor:'#E2EFFF',alignItems:'center',justifyContent:'center'},identityCopy:{flex:1,minWidth:0,gap:2},tripCode:{fontSize:18,lineHeight:25,fontWeight:'800',color:'#142441'},timestamp:{fontSize:10,lineHeight:16,color:'#344966'},badge:{flexDirection:'row',alignItems:'center',gap:4,paddingHorizontal:8,paddingVertical:6,borderRadius:20,flexShrink:1,maxWidth:150},badgeText:{fontSize:10,lineHeight:15,fontWeight:'800',flexShrink:1},
  stop:{flexDirection:'row',alignItems:'stretch',gap:9},marker:{width:22,alignItems:'center',position:'relative'},connector:{position:'absolute',top:26,bottom:-8,borderLeftWidth:1,borderColor:'#BBD1F1'},stopCopy:{flex:1,minWidth:0,gap:1},stopLabel:{fontSize:10,lineHeight:15,color:'#657B99'},address:{fontSize:13,lineHeight:20,fontWeight:'700',color:'#142441'},
  total:{flexDirection:'row',alignItems:'center',gap:8,justifyContent:'space-between',backgroundColor:'#E7F2FF',padding:10,borderRadius:8,marginVertical:5},totalLabel:{fontSize:12,lineHeight:19,fontWeight:'800',color:'#142441'},totalAmount:{fontSize:21,lineHeight:28,fontWeight:'800',color:'#005CFF',flexShrink:1},
  driver:{flexDirection:'row',alignItems:'center',gap:10},driverCopy:{flex:1,minWidth:0,gap:2},driverName:{fontSize:13,lineHeight:20,fontWeight:'800',color:'#142441'},driverVehicle:{fontSize:11,lineHeight:17,color:'#526783'},
  notice:{flexDirection:'row',alignItems:'center',gap:8,borderRadius:10,padding:12},noticeText:{flex:1,minWidth:0,fontSize:11,lineHeight:18,color:'#1D3A50'},
});
