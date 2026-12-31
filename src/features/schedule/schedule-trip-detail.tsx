import {useState} from 'react';
import {ActivityIndicator,Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
import {AppIcon,type AppIconName} from '@/components/brand/app-icon';
import {DetailModal} from '@/components/brand/detail-modal';
import {ThemedText as Text} from '@/components/themed-text';
import {useLayoutMode} from '@/hooks/use-layout-mode';
import {formatFare,VehicleOptions} from '../booking/booking-model';
import {formatPickupTime} from '../booking/booking-schedule-model';
import {ScheduleReminderOptIn} from '../notifications/customer-notifications';
import {TripComplaint} from '../support/trip-complaint';
import type {CustomerTrip} from '../trips/trip-client';
import {canCancelTrip,canStartNewTrip} from '../trips/trip-state';
import {TripTrackingCard} from '../trips/trip-tracking-card';
import {TripReceiptCard} from '../trips/trip-receipt-card';
import {scheduleDetailPresentation} from './schedule-detail-model';

function InfoRow({icon,label,value,danger=false,last=false}:{icon:AppIconName;label:string;value:string;danger?:boolean;last?:boolean}){
 return <View style={[s.infoRow,!last&&s.rowBorder]}><AppIcon name={icon} size={17} color="#526789"/>
  <Text style={s.rowLabel}>{label}</Text><Text style={[s.rowValue,danger&&s.danger]}>{value}</Text></View>;
}
function DetailAction({label,icon,onPress,disabled=false,danger=false}:{label:string;icon:AppIconName;onPress:()=>void;disabled?:boolean;danger?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled} onPress={onPress}
  style={({pressed})=>[s.action,danger&&s.cancelAction,{opacity:disabled?0.5:pressed?0.75:1}]}>
  <AppIcon name={icon} size={20} color={danger?'#ED283F':'#0065FF'}/><Text style={[s.actionText,danger&&s.danger]}>{label}</Text>
 </Pressable>;
}
export function ScheduleTripDetail({trip,busy,error,onCancel,onRefresh,onRetry}:{trip:CustomerTrip;busy:boolean;error:string;onCancel:()=>void;onRefresh:()=>void;onRetry:()=>void}){
 const [dialog,setDialog]=useState<'cancel'|'support'|null>(null),model=scheduleDetailPresentation(trip);
 const compact=useWindowDimensions().width<390;
 const {compact:edgeToEdge}=useLayoutMode();
 const live=['assigned','arrived','in-progress'].includes(trip.status),driver=trip.driver;
 const tone=model.cancelled?'#EC1734':trip.status==='completed'?'#07833E':'#0065FF';
 const statusIcon=model.cancelled?'cancel':trip.status==='completed'?'check':'calendar';
 const cancelledAt=model.cancelledAt?new Date(model.cancelledAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour12:false}):'Chưa có thông tin';
 return <View nativeID="ymo-schedule-detail" style={[s.card,edgeToEdge&&s.mobileCard]}>
  <View style={[s.banner,model.cancelled&&s.cancelledBanner,edgeToEdge&&s.square]}>
   <View style={s.bannerCopy}><View style={s.statusRow}>
    {busy?<ActivityIndicator color={tone} size="small"/>:<AppIcon name={statusIcon} size={25} color={tone}/>}
    <Text accessibilityRole="header" aria-level={2} accessibilityLiveRegion="polite" style={[s.statusTitle,{color:tone}]}>{model.title}</Text>
   </View><Text style={s.description}>{model.description}</Text></View>
  </View>
  <View style={[s.tripCode,edgeToEdge&&s.mobileCode]}><Text style={s.codeText}>Mã chuyến: {trip.tripCode}</Text></View>
  <View style={s.stops}>
   <View style={s.stop}><View style={s.marker}><View style={s.origin}/><View style={s.connector}/></View><View style={s.stopCopy}><Text style={s.stopLabel}>Điểm đón</Text><Text style={s.address}>{trip.pickupLabel}</Text></View></View>
   <View style={s.stop}><View style={s.marker}><AppIcon name="pin" size={21} color="#18AF43"/></View><View style={s.stopCopy}><Text style={s.stopLabel}>Điểm đến</Text><Text style={s.address}>{trip.destinationLabel}</Text></View></View>
  </View>
  <View style={[s.summary,edgeToEdge&&s.square]}>
   <View style={[s.stat,compact&&s.compactStat]}><AppIcon name={trip.serviceId==='motorbike'?'bike':'car'} size={24} color="#087CF4"/><View style={s.statCopy}><Text style={s.statLabel}>Loại xe</Text><Text style={s.statValue}>{VehicleOptions.find(v=>v.id===trip.serviceId)?.name}</Text></View></View>
   <View style={[s.stat,s.middleStat,compact&&s.compactStat]}><AppIcon name="road" size={21} color="#087CF4"/><View style={s.statCopy}><Text style={s.statLabel}>Quãng đường</Text><Text style={s.statValue}>{(trip.distanceMeters/1000).toLocaleString('vi-VN',{maximumFractionDigits:1})} km</Text></View></View>
   <View style={[s.stat,s.fareStat,compact&&s.compactStat]}><AppIcon name="wallet" size={20} color="#087CF4"/><View style={s.statCopy}><Text style={s.statLabel}>Giá dự kiến</Text><Text style={s.fare}>{formatFare(trip.amount)}</Text></View></View>
  </View>
  {model.cancelled?<View style={[s.section,edgeToEdge&&s.square]}>
   <View style={s.sectionHeading}><AppIcon name="info" size={20} color="#0065FF"/><Text accessibilityRole="header" aria-level={3} style={s.sectionTitle}>Thông tin hủy chuyến</Text></View>
   <View style={s.sectionBody}>
    <InfoRow icon="person" label="Người thực hiện" value={model.actor}/>
    <InfoRow icon="calendar" label="Thời điểm hủy" value={cancelledAt}/>
    <InfoRow icon="wallet" label="Trạng thái thanh toán" value={model.payment} danger={trip.paymentStatus==='cancelled'||trip.paymentStatus==='failed'}/>
    <InfoRow icon="document" label="Lý do" value={model.reason} last/>
   </View>
  </View>:<View style={[s.section,edgeToEdge&&s.square]}>
   <View style={s.sectionHeading}><AppIcon name="calendar" size={20} color="#0065FF"/><Text accessibilityRole="header" aria-level={3} style={s.sectionTitle}>Thông tin lịch đón</Text></View>
   <View style={s.sectionBody}>
    <InfoRow icon="clock" label="Giờ đón" value={trip.scheduledPickupAt?formatPickupTime(trip.scheduledPickupAt):'Chưa có thông tin'}/>
    <InfoRow icon="cash" label="Phương thức thanh toán" value="Tiền mặt"/>
    <InfoRow icon="wallet" label="Trạng thái thanh toán" value={model.payment} last/>
   </View>
   {trip.status==='scheduled'&&<View style={s.reminders}><ScheduleReminderOptIn/></View>}
  </View>}
  {live&&<><TripTrackingCard key={trip.id+':'+(trip.status==='in-progress'?'ride':'pickup')} trip={trip}/>
   {driver&&<View style={[s.section,edgeToEdge&&s.square]}><View style={s.sectionHeading}><AppIcon name="person" size={20} color="#0065FF"/><Text style={s.sectionTitle}>Tài xế và phương tiện</Text></View><View style={s.sectionBody}>
    <InfoRow icon="person" label="Tài xế" value={driver.name||'Chưa cập nhật'}/>
    <InfoRow icon="car" label="Phương tiện" value={[driver.vehicleBrand,driver.vehicleColor].filter(Boolean).join(' · ')||'Chưa cập nhật'}/>
    <InfoRow icon="document" label="Biển số" value={driver.licensePlate||'Chưa cập nhật'} last/>
   </View></View>}
  </>}
  {trip.status==='completed'&&trip.receipt&&<TripReceiptCard trip={trip} embedded/>}
  <Pressable accessibilityRole="button" accessibilityLabel="Hỗ trợ chuyến này" onPress={()=>setDialog('support')} style={({pressed})=>[s.support,edgeToEdge&&s.square,{opacity:pressed?0.75:1}]}>
   <AppIcon name="support" size={23} color="#0065FF"/><Text style={s.supportText}>Hỗ trợ chuyến này</Text><AppIcon name="chevron" size={24} color="#0065FF"/>
  </Pressable>
  {!!error&&<Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.error}>{error}</Text>}
  <DetailAction label="Kiểm tra trạng thái" icon="refresh" disabled={busy} onPress={onRefresh}/>
  {canCancelTrip(trip)&&<DetailAction label={trip.status==='scheduled'?'Hủy lịch':'Hủy chuyến'} icon="cancel" danger disabled={busy} onPress={()=>setDialog('cancel')}/>}
  {canStartNewTrip(trip)&&<DetailAction label="Đặt chuyến mới" icon="car" disabled={busy} onPress={onRetry}/>}
  {dialog==='support'&&<TripComplaint mode="support" tripId={trip.id} page={edgeToEdge} fullscreenModal={edgeToEdge} onClose={()=>setDialog(null)}/>}
  <DetailModal visible={dialog==='cancel'&&canCancelTrip(trip)} title="Hủy yêu cầu đặt xe?" onClose={()=>setDialog(null)}>
   <Text style={s.confirmText}>Bạn chỉ có thể hủy trước khi chuyến bắt đầu. YMo sẽ kiểm tra trạng thái trên máy chủ; yêu cầu hủy không tự động hoàn tiền.</Text>
   <DetailAction label="Xác nhận hủy" icon="cancel" danger disabled={busy} onPress={()=>{setDialog(null);onCancel();}}/>
  </DetailModal>
 </View>;
}
const s=StyleSheet.create({
 card:{backgroundColor:'#FFFFFF',borderRadius:20,padding:12,gap:12,borderWidth:1,borderColor:'#E5F0FF',boxShadow:'0 8px 24px #3575C20A'},
 mobileCard:{paddingHorizontal:0,paddingTop:0,borderRadius:0,borderWidth:0,boxShadow:'none'},square:{borderRadius:0},mobileCode:{marginHorizontal:12},
 banner:{minHeight:90,backgroundColor:'#E9F4FF',borderRadius:14,flexDirection:'row',alignItems:'center',overflow:'hidden',paddingHorizontal:12},cancelledBanner:{backgroundColor:'#FFF0F2'},
 bannerCopy:{flex:1,minWidth:0,gap:5,paddingVertical:14,zIndex:1},statusRow:{flexDirection:'row',alignItems:'center',gap:7},statusTitle:{fontSize:18,lineHeight:25,fontWeight:'800',flexShrink:1},description:{fontSize:11,lineHeight:17,color:'#4F6585',paddingLeft:32},
 tripCode:{alignSelf:'flex-start',backgroundColor:'#E5F0FF',borderRadius:12,paddingHorizontal:10,paddingVertical:3},codeText:{fontSize:10,lineHeight:16,fontWeight:'700',color:'#38527A'},
 stops:{gap:9,paddingHorizontal:10,paddingVertical:2},stop:{flexDirection:'row',alignItems:'stretch',gap:8},marker:{width:20,alignItems:'center',paddingTop:3},origin:{width:12,height:12,borderRadius:6,borderWidth:3,borderColor:'#007AFF'},connector:{position:'absolute',top:20,bottom:-10,borderLeftWidth:1.5,borderStyle:'dashed',borderColor:'#89BFFF'},stopCopy:{flex:1,minWidth:0},stopLabel:{fontSize:12,lineHeight:17,fontWeight:'800',color:'#142441'},address:{fontSize:11,lineHeight:17,color:'#253D60'},
 summary:{flexDirection:'row',backgroundColor:'#EBF4FF',borderRadius:14,paddingVertical:12,paddingHorizontal:7},stat:{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6,paddingHorizontal:3},middleStat:{borderLeftWidth:1,borderRightWidth:1,borderColor:'#C7DFFF'},fareStat:{flex:1.3},compactStat:{flexDirection:'column',gap:4},statCopy:{flexShrink:1,minWidth:0,gap:2},statLabel:{fontSize:10,lineHeight:15,color:'#4D6283'},statValue:{fontSize:12,lineHeight:18,fontWeight:'800',color:'#152947'},fare:{fontSize:15,lineHeight:21,fontWeight:'800',color:'#0065FF'},
 section:{backgroundColor:'#F3F8FE',borderRadius:14,overflow:'hidden'},sectionHeading:{flexDirection:'row',alignItems:'center',gap:7,backgroundColor:'#DEEEFF',paddingHorizontal:12,paddingVertical:8},sectionTitle:{fontSize:13,lineHeight:19,fontWeight:'800',color:'#182D4C',flexShrink:1},sectionBody:{paddingHorizontal:12,paddingBottom:5},infoRow:{flexDirection:'row',alignItems:'center',gap:7,paddingVertical:7,minHeight:32},rowBorder:{borderBottomWidth:1,borderColor:'#E3EDF9'},rowLabel:{flex:1,fontSize:10.5,lineHeight:16,color:'#3F5577'},rowValue:{flex:1.25,minWidth:0,fontSize:10.5,lineHeight:16,textAlign:'right',color:'#203B62'},danger:{color:'#ED283F'},reminders:{paddingHorizontal:12,paddingBottom:10},
 support:{minHeight:42,flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:13,paddingVertical:8,backgroundColor:'#DCEEFF',borderRadius:13,marginTop:4},supportText:{flex:1,fontSize:13,lineHeight:20,fontWeight:'800',color:'#0065FF'},action:{minHeight:44,borderWidth:1.3,borderColor:'#0065FF',borderRadius:12,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,paddingHorizontal:12,paddingVertical:8},actionText:{fontSize:13,lineHeight:20,fontWeight:'800',color:'#0065FF'},cancelAction:{borderColor:'#FFCDD5',backgroundColor:'#FFF6F7'},error:{fontSize:12,lineHeight:18,color:'#CA213A'},confirmText:{fontSize:13,lineHeight:21,color:'#385274'},
});
