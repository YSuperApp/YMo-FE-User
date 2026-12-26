import { Pressable,StyleSheet,View } from 'react-native';
import { AppIcon } from '@/components/brand/app-icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatFare,VehicleOptions } from '../booking/booking-model';
import { historyDate,historyStatusLabel,type HistoryItem,type HistoryStatus } from './history-model';

export function HistoryStatusBadge({status}:{status:HistoryStatus}){
  const theme=useTheme();
  return <View style={[styles.badge,{backgroundColor:theme.backgroundElement}]}>
    <ThemedText type="smallBold" style={{color:status==='completed'?theme.primary:theme.textSecondary}}>{historyStatusLabel[status]}</ThemedText>
  </View>;
}
export function HistoryStops({pickup,destination}:{pickup:string;destination:string}){
  const theme=useTheme();
  return <View style={styles.stops}>
    <View style={styles.stop}><AppIcon name="location" color={theme.primary} size={19}/><View style={styles.stopText}><ThemedText type="small" themeColor="textSecondary">Điểm đón</ThemedText><ThemedText style={styles.address}>{pickup}</ThemedText></View></View>
    <View style={styles.stop}><AppIcon name="pin" color={theme.danger} size={19}/><View style={styles.stopText}><ThemedText type="small" themeColor="textSecondary">Điểm đến</ThemedText><ThemedText style={styles.address}>{destination}</ThemedText></View></View>
  </View>;
}
export function HistoryTripCard({item,onOpen}:{item:HistoryItem;onOpen:()=>void}){
  const theme=useTheme(),vehicle=VehicleOptions.find(v=>v.id===item.serviceId);
  return <Pressable accessibilityRole="button" accessibilityLabel={'Xem chi tiết chuyến '+item.tripCode} onPress={onOpen}
    style={({pressed})=>[styles.card,{backgroundColor:theme.surface,borderColor:theme.border,opacity:pressed?0.82:1}]}>
    <View style={styles.row}>
      <View style={styles.meta}><AppIcon name={vehicle?.icon??'car'} color={theme.primary} size={23}/><ThemedText type="smallBold">{vehicle?.name}</ThemedText></View>
      <HistoryStatusBadge status={item.status}/>
    </View>
    <ThemedText themeColor="textSecondary" type="small">{historyDate(item.createdAt)} · {item.tripCode}</ThemedText>
    <HistoryStops pickup={item.pickupLabel} destination={item.destinationLabel}/>
    <View style={[styles.bottom,{borderColor:theme.border}]}>
      <View style={styles.stopText}><ThemedText type="small" themeColor="textSecondary">{item.status==='completed'?'Cước chuyến':'Giá dự kiến khi đặt'}</ThemedText><ThemedText style={[styles.amount,{color:theme.primary}]}>{formatFare(item.amount)}</ThemedText></View>
      <View style={styles.meta}><ThemedText type="smallBold" style={{color:theme.primary}}>Chi tiết</ThemedText><AppIcon name="chevron" color={theme.primary}/></View>
    </View>
  </Pressable>;
}
const styles=StyleSheet.create({
  card:{borderWidth:1,borderRadius:18,padding:16,gap:12,minWidth:0},
  row:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'},
  meta:{flexDirection:'row',alignItems:'center',gap:6,flexShrink:1},badge:{paddingHorizontal:10,paddingVertical:5,borderRadius:12,flexShrink:1},
  stops:{gap:12},stop:{flexDirection:'row',alignItems:'flex-start',gap:10},stopText:{flex:1,minWidth:0},address:{fontWeight:'600'},
  bottom:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderTopWidth:1,paddingTop:12,gap:8},amount:{fontSize:21,fontWeight:'700'},
});
