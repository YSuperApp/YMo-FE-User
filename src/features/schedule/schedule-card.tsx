import {Pressable,StyleSheet,View} from 'react-native';
import {AppIcon} from '@/components/brand/app-icon';
import {ThemedText as Text} from '@/components/themed-text';
import {formatFare} from '../booking/booking-model';
import {formatPickupTime,pickupTimeFields} from '../booking/booking-schedule-model';
import {historyColors as c} from '../history/history-colors';
import {scheduleStatusText,scheduleVehicleText,type ScheduleItem} from './schedule-model';

export function ScheduleCard({item,onOpen}:{item:ScheduleItem;onOpen:()=>void}) {
  const cancelled=item.status==='cancelled';
  const distance=(item.distanceMeters/1000).toLocaleString('vi-VN',{maximumFractionDigits:1})+' km';
  return <Pressable accessibilityRole="button" accessibilityLabel={'Xem lịch '+item.tripCode} onPress={onOpen} testID={'schedule-card-'+item.id}
    style={({pressed})=>[s.card,{opacity:pressed?0.82:1}]}>
    <View style={s.header}>
      <Text numberOfLines={2} style={s.time}>{pickupTimeFields(item.scheduledPickupAt).time} · {scheduleVehicleText[item.serviceId]}</Text>
      <View style={[s.badge,cancelled&&s.cancelledBadge]}><AppIcon name={cancelled?'cancel':'calendar'} size={15} color={cancelled?'#C75021':c.primary}/>
        <Text style={[s.badgeText,cancelled&&s.cancelledText]}>{scheduleStatusText[item.status]}</Text></View>
    </View>
    <View style={s.body}>
      <View style={s.route}>
        <View style={s.stop}><View style={s.marker}><View style={s.origin}/><View style={s.connector}/></View><Text numberOfLines={2} style={s.address}>{item.pickupLabel}</Text></View>
        <View style={s.stop}><View style={s.marker}><AppIcon name="pin" size={18} color={c.destination}/></View><Text numberOfLines={2} style={s.address}>{item.destinationLabel}</Text></View>
      </View>
      <View style={s.fare}><Text style={s.fareLabel}>Giá dự kiến</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={s.amount}>{formatFare(item.amount)}</Text></View>
    </View>
    <View style={s.metadata}>
      <View style={s.metaItem}><AppIcon name="pin" size={13} color={c.secondary}/><Text style={s.metaText}>{distance}</Text></View>
      <View style={s.divider}/>
      <View style={[s.metaItem,s.pickupMeta]}><AppIcon name="calendar" size={13} color={c.secondary}/><Text style={s.metaText}>Đón lúc {formatPickupTime(item.scheduledPickupAt)}</Text></View>
    </View>
  </Pressable>;
}
const s=StyleSheet.create({
  card:{backgroundColor:c.surface,padding:16,gap:10,minWidth:0},
  header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8},time:{flex:1,minWidth:0,fontSize:14,lineHeight:21,color:'#6D7480',fontWeight:'600'},
  badge:{flexDirection:'row',alignItems:'center',gap:5,borderRadius:20,paddingHorizontal:9,paddingVertical:5,backgroundColor:'#E1EFFF',flexShrink:0},badgeText:{fontSize:11,lineHeight:16,fontWeight:'700',color:c.primary},cancelledBadge:{backgroundColor:'#FFF0E9'},cancelledText:{color:'#C75021'},
  body:{flexDirection:'row',alignItems:'center',gap:12},route:{flex:1,minWidth:0,gap:5},stop:{flexDirection:'row',alignItems:'flex-start',gap:7},marker:{width:16,minHeight:21,alignItems:'center',justifyContent:'center'},
  origin:{width:10,height:10,borderRadius:5,borderWidth:2.5,borderColor:c.primary},connector:{position:'absolute',top:18,height:10,borderLeftWidth:1,borderStyle:'dotted',borderColor:'#C9D9EC'},address:{flex:1,fontSize:12,lineHeight:20,color:'#17233D'},
  fare:{width:116,alignItems:'flex-end',gap:3},fareLabel:{fontSize:11,lineHeight:17,color:'#7A8191'},amount:{fontSize:20,lineHeight:27,fontWeight:'800',color:'#121C37'},
  metadata:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:7},metaItem:{flexDirection:'row',alignItems:'center',gap:4},pickupMeta:{flexShrink:1},metaText:{fontSize:10.5,lineHeight:17,color:'#7A8191'},divider:{width:1,height:11,backgroundColor:'#D2DBE9',marginHorizontal:3},
});
