import { Pressable,StyleSheet,View } from 'react-native';
import { AppIcon } from '@/components/brand/app-icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { useLayoutMode } from '@/hooks/use-layout-mode';
import { formatFare } from '../booking/booking-model';
import { historyTime,historyStatusLabel,type HistoryItem,type HistoryStatus } from './history-model';
import {historyColors as c} from './history-colors';
import {HistoryIcon} from './history-icon';

export function HistoryStatusBadge({status}:{status:HistoryStatus}){
  return <ThemedText style={[styles.status,{color:status==='completed'?c.success:status==='cancelled'?c.cancelled:c.secondary}]}>{historyStatusLabel[status]}</ThemedText>;
}
export function HistoryStops({pickup,destination}:{pickup:string;destination:string}){
  const theme=useTheme();
  return <View style={styles.stops}>
    <View style={styles.stop}><AppIcon name="location" color={theme.primary} size={19}/><View style={styles.stopText}><ThemedText type="small" themeColor="textSecondary">Điểm đón</ThemedText><ThemedText style={styles.address}>{pickup}</ThemedText></View></View>
    <View style={styles.stop}><AppIcon name="pin" color={theme.danger} size={19}/><View style={styles.stopText}><ThemedText type="small" themeColor="textSecondary">Điểm đến</ThemedText><ThemedText style={styles.address}>{destination}</ThemedText></View></View>
  </View>;
}
export function HistoryTripCard({item,onOpen,onRate}:{item:HistoryItem;onOpen:()=>void;onRate:()=>void}){
  const {wide}=useLayoutMode();
  const vehicle={motorbike:'YMo Bike',car4:'YMo Car 4',car7:'YMo Car 7'}[item.serviceId];
  const cancelled=item.status==='cancelled';
  const payment=cancelled?'Chuyến đi đã hủy':item.status==='unmatched'?'Không tìm được tài xế':item.paymentMethod==='cash'?'Thanh toán tiền mặt':null;
  const distance=item.distanceMeters==null?null:(item.distanceMeters/1000).toLocaleString('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:1})+' km';
  return <View testID={'history-trip-'+item.id} style={styles.card}>
    <Pressable accessibilityRole="button" accessibilityLabel={'Xem chi tiết chuyến '+item.tripCode} onPress={onOpen}
      style={({pressed})=>[StyleSheet.absoluteFill,{backgroundColor:pressed?c.primarySoft:c.surface}]}/>
    <View pointerEvents="none">
    <View style={styles.row}>
      <ThemedText numberOfLines={1} style={styles.time}>{historyTime(item.createdAt)} · {vehicle}</ThemedText>
      <HistoryStatusBadge status={item.status}/>
    </View>
    <View style={styles.body}>
      <View style={styles.route}>
        <View style={styles.routeRow}><View style={styles.marker}><View style={styles.origin}/><View style={styles.connector}/></View><ThemedText numberOfLines={1} style={styles.routeAddress}>{item.pickupLabel}</ThemedText></View>
        <View style={styles.routeRow}><View style={styles.marker}><HistoryIcon name="pin" color={c.destination} size={14}/></View><ThemedText numberOfLines={1} style={styles.routeAddress}>{item.destinationLabel}</ThemedText></View>
      </View>
      <View style={styles.fare}><ThemedText style={styles.fareLabel}>{item.status==='completed'?'Giá chuyến':'Giá dự kiến'}</ThemedText><ThemedText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={[styles.amount,wide&&styles.desktopAmount]}>{formatFare(item.amount)}</ThemedText></View>
    </View>
    </View>
    <View pointerEvents="box-none" style={styles.footer}>
        <View pointerEvents="none" style={styles.metadata}>
          {distance&&<><HistoryIcon name="pin" size={12} color={c.secondary}/><ThemedText style={styles.detail}>{distance}</ThemedText></>}
          {distance&&payment&&<View style={styles.divider}/>}
          {payment&&<>{item.status==='completed'?<HistoryIcon name="creditCard" size={13} color={c.secondary}/>:<View style={styles.cancelIcon}><HistoryIcon name="close" size={9} color={c.secondary}/></View>}<ThemedText numberOfLines={1} style={[styles.detail,{flexShrink:1}]}>{payment}</ThemedText></>}
        </View>
      {item.status==='completed'&&<Pressable accessibilityRole="button" accessibilityLabel={'Đánh giá chuyến '+item.tripCode} onPress={onRate} hitSlop={6} style={({pressed})=>[styles.rateButton,{opacity:pressed?0.65:1}]}>
        <AppIcon name="starOutline" size={11} color={c.primary}/><ThemedText style={styles.rateText}>Đánh giá</ThemedText>
      </Pressable>}
    </View>
  </View>;
}
const styles=StyleSheet.create({
  card:{marginHorizontal:16,paddingVertical:10,borderBottomWidth:1,borderBottomColor:'#DADFE8',backgroundColor:c.surface,minWidth:0},
  row:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:12,marginBottom:5},time:{flexShrink:1,color:'#626B80',fontSize:12,lineHeight:16},status:{fontSize:11,lineHeight:16,fontWeight:'700',flexShrink:1},
  body:{flexDirection:'row',gap:8},route:{flex:1,minWidth:0},routeRow:{flexDirection:'row',alignItems:'center',gap:7,minHeight:22},
  marker:{width:14,height:22,alignItems:'center',justifyContent:'center'},origin:{width:8,height:8,borderRadius:4,borderWidth:2,borderColor:'#075FFF',backgroundColor:c.surface},
  connector:{position:'absolute',top:16,height:10,borderLeftWidth:1,borderColor:'#CDD5E2',borderStyle:'dotted'},routeAddress:{flex:1,fontSize:12,lineHeight:19,color:'#171C32'},
  footer:{flexDirection:'row',alignItems:'center',gap:8,marginTop:3},metadata:{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',minHeight:20,gap:4},detail:{color:'#6C7488',fontSize:10.5,lineHeight:16},divider:{width:1,height:10,marginHorizontal:5,backgroundColor:'#CED4E0'},
  rateButton:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:3,paddingHorizontal:6,minHeight:22,borderWidth:1,borderColor:c.primary,borderRadius:5},rateText:{fontSize:10,lineHeight:14,fontWeight:'600',color:c.primary},
  cancelIcon:{width:12,height:12,borderRadius:6,borderWidth:1,borderColor:c.secondary,alignItems:'center',justifyContent:'center'},
  fare:{width:100,alignItems:'flex-end',paddingTop:2,gap:2},fareLabel:{fontSize:11,lineHeight:17,color:c.secondary},
  stops:{gap:12},stop:{flexDirection:'row',alignItems:'flex-start',gap:10},stopText:{flex:1,minWidth:0},address:{fontWeight:'600'},
  amount:{fontSize:18,lineHeight:23,fontWeight:'800',color:'#111630',letterSpacing:-0.4},
  desktopAmount:{fontSize:16,lineHeight:21},
});
