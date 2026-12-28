import {useCallback,useRef,useState,type ComponentRef} from 'react';
import {router,useFocusEffect} from 'expo-router';
import {Pressable,ScrollView,StyleSheet,TextInput,View,useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AppIcon} from '@/components/brand/app-icon';
import {ThemedText} from '@/components/themed-text';
import {Fonts} from '@/constants/theme';
import {useBooking} from '@/features/booking/booking-provider';
import {validateJourney} from '@/features/booking/booking-model';
import type {MapStatus} from '@/features/maps/map-model';
import {AppRoutes} from '@/navigation/routes';
import {usePickupFlow} from './pickup-flow-provider';
import {usePickupSelection} from './use-pickup-selection';
import type {PendingPickup} from './pickup-flow-store';
import {PickupMap} from './pickup-map';

export function PickupScreen(){
  const flow=usePickupFlow();
  if(!flow.hydrated)return <View style={styles.empty}><ThemedText>Đang tải điểm đến…</ThemedText></View>;
  if(!flow.pending)return <View style={styles.empty}>
    <AppIcon name="pin" size={42} color="#0075FF"/><ThemedText>Hãy chọn điểm đến để bắt đầu chuyến đi.</ThemedText>
    <Pressable accessibilityRole="button" onPress={()=>router.replace(AppRoutes.home.href)} style={styles.confirm}><ThemedText style={styles.buttonText}>Về trang chủ</ThemedText></Pressable>
  </View>;
  return <PickupWorkspace key={flow.pending.id} pending={flow.pending}/>;
}
function PickupWorkspace({pending}:{pending:PendingPickup}){
  const selection=usePickupSelection(pending.pickupPlace);
  const {setDraft}=useBooking(),flow=usePickupFlow();
  const {width,height}=useWindowDimensions(),compact=width<768,desktop=width>=1024;
  const insets=useSafeAreaInsets();
  const [status,setStatus]=useState<MapStatus>('loading'),[message,setMessage]=useState(''),[interactive,setInteractive]=useState(true);
  const input=useRef<ComponentRef<typeof TextInput>>(null),submitted=useRef(false);
  useFocusEffect(useCallback(()=>{submitted.current=false;},[]));
  function confirm(){
    if(!selection.selection||selection.busy||selection.locating||selection.resolvingAddress||submitted.current)return;
    const pickup=selection.selection;
    const error=validateJourney(pickup.label,pending.destination,pickup,pending.destinationPlace);
    if(error){setMessage(error.message);return;}
    submitted.current=true;
    flow.setPickup(pickup);
    setDraft({pickup:pickup.label,destination:pending.destination,pickupPlace:pickup,destinationPlace:pending.destinationPlace,vehicleId:'motorbike',isExample:false});
    router.push(AppRoutes.booking.href);
  }
  const disabled=!selection.selection||selection.busy||selection.locating||selection.resolvingAddress;
  return <ScrollView nativeID="ymo-pickup-page" role="main" style={styles.page} contentContainerStyle={{paddingBottom:Math.max(desktop?12:24,insets.bottom+12)}}
    showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
    <View style={[styles.banner,{height:(desktop?112:154)+insets.top}]}>
      <View style={[styles.bannerInner,desktop&&{maxWidth:728}]}>
        <View style={[styles.titleRow,{paddingTop:(desktop?16:24)+insets.top}]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Quay lại trang chủ" onPress={()=>router.canGoBack()?router.back():router.replace(AppRoutes.home.href)} style={styles.back}><AppIcon name="back" color="#FFFFFF" size={24}/></Pressable>
          <View style={{flex:1,gap:3}}><ThemedText accessibilityRole="header" aria-level={1} style={[styles.title,compact&&{fontSize:23,lineHeight:31},desktop&&{fontSize:22,lineHeight:30}]}>Xác nhận điểm đón</ThemedText>
            <ThemedText style={styles.subtitle}>Kiểm tra và điều chỉnh vị trí đón trước khi tiếp tục</ThemedText></View>
        </View>
      </View>
    </View>
    <View style={[styles.card,compact&&styles.compactCard,desktop&&styles.desktopCard]}>
      <View style={styles.searchRow}>
        <View style={styles.inputWrap}><AppIcon name="pin" size={20} color="#344C6C"/>
          <TextInput ref={input} accessibilityLabel="Địa chỉ điểm đón" placeholder={selection.resolvingAddress?'Đang xác định địa chỉ…':'Nhập địa chỉ điểm đón'} placeholderTextColor="#778BA6" value={selection.query}
            onChangeText={value=>{selection.changeQuery(value);setMessage('');}} onFocus={()=>selection.setFocused(true)}
            onSubmitEditing={()=>void selection.findAddress()} returnKeyType="search" maxLength={200} style={styles.input}/>
          {!!selection.query&&<Pressable accessibilityRole="button" accessibilityLabel="Xóa địa chỉ điểm đón" onPress={()=>{selection.changeQuery('');input.current?.focus();}} style={styles.clear}><AppIcon name="close" size={17} color="#657E9F"/></Pressable>}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={selection.busy?'Đang tìm…':'Tìm kiếm'} onPress={()=>void selection.findAddress()} disabled={selection.busy} style={[styles.searchButton,compact&&styles.searchIconButton]}><AppIcon name="search" size={18} color="#FFFFFF"/>{!compact&&<ThemedText style={styles.searchText}>{selection.busy?'Đang tìm…':'Tìm kiếm'}</ThemedText>}</Pressable>
      </View>
      {selection.focused&&selection.suggestions.length>0&&<View style={styles.suggestions}>
        {selection.suggestions.map(item=><Pressable key={item.placeId} accessibilityRole="button" onPress={()=>void selection.findAddress(item)} style={styles.suggestion}><AppIcon name="pin" size={18} color="#0075FF"/><ThemedText style={styles.suggestionText}>{item.label}</ThemedText></Pressable>)}
      </View>}
      {!!(message||selection.error||selection.resolvingAddress||selection.canRetryAddress)&&<View style={[styles.feedback,desktop&&styles.desktopFeedback]}>
        {!!(message||selection.error)&&<ThemedText accessibilityLiveRegion="polite" style={[styles.error,desktop&&{flex:1}]}>{message||selection.error}</ThemedText>}
        {selection.resolvingAddress&&<ThemedText accessibilityLiveRegion="polite" style={styles.tipText}>Đang tra địa chỉ từ vị trí đã chọn…</ThemedText>}
        {selection.canRetryAddress&&<Pressable accessibilityRole="button" onPress={selection.retryAddress} style={{minHeight:44,justifyContent:'center',alignSelf:'flex-start'}}><ThemedText type="linkPrimary">Thử lấy địa chỉ lại</ThemedText></Pressable>}
      </View>}
      <View nativeID="ymo-pickup-map" style={[styles.map,{height:compact?Math.max(260,Math.min(height-330,420)):desktop?Math.max(200,Math.min(height-430,280)):Math.max(200,Math.min(height-420,400))}]}>
        <PickupMap selectionMode point={selection.point} onSelect={selection.pickOnMap} onStatus={setStatus} onInteractiveChange={setInteractive}/>
        {status!=='ready'&&<View pointerEvents="none" style={styles.mapStatus}><ThemedText style={styles.mapStatusText}>{status==='error'?'Chưa tải được bản đồ. Bạn vẫn có thể tìm địa chỉ.':'Đang tải bản đồ…'}</ThemedText></View>}
      </View>
      <View style={styles.tip}><AppIcon name="info" color="#51749E" size={19}/><ThemedText style={styles.tipText}>{selection.locating?'Đang lấy vị trí hiện tại của bạn…':interactive?'Kéo bản đồ để đưa vị trí đón chính xác vào ghim cố định ở giữa.':'Bản đồ chưa sẵn sàng. Bạn có thể tìm địa chỉ điểm đón.'}</ThemedText></View>
      <Pressable nativeID="ymo-pickup-confirm" accessibilityRole="button" onPress={confirm} disabled={disabled} accessibilityState={{disabled}} style={({pressed})=>[styles.confirm,desktop&&{minHeight:48,padding:10},{opacity:disabled?0.5:pressed?0.85:1}]}><AppIcon name="check" color="#FFFFFF" size={24}/><ThemedText style={styles.buttonText}>Xác nhận điểm đón</ThemedText></Pressable>
    </View>
  </ScrollView>;
}
const styles=StyleSheet.create({
  page:{flex:1,backgroundColor:'#EDF6FF'},empty:{flex:1,alignItems:'center',justifyContent:'center',padding:24,gap:20},
  banner:{height:154,backgroundColor:'#0476F6',overflow:'hidden'},bannerInner:{width:'100%',maxWidth:900,alignSelf:'center',height:'100%'},
  titleRow:{flexDirection:'row',alignItems:'flex-start',gap:14,paddingHorizontal:24,paddingTop:24},
  back:{width:40,height:40,borderRadius:12,backgroundColor:'#FFFFFF30',alignItems:'center',justifyContent:'center'},title:{fontSize:28,lineHeight:37,fontWeight:'800',color:'#FFFFFF',letterSpacing:-0.6},subtitle:{fontSize:12,lineHeight:19,color:'#ECF7FF'},
  card:{width:'100%',maxWidth:840,alignSelf:'center',marginTop:-56,padding:20,borderRadius:24,backgroundColor:'#FFFFFF',gap:16,boxShadow:'0 10px 32px #2E79C510'},compactCard:{width:'100%',padding:14,borderRadius:21,gap:14},
  desktopCard:{maxWidth:680,marginTop:-32,padding:14,gap:10,borderRadius:20},
  feedback:{gap:4},desktopFeedback:{flexDirection:'row',alignItems:'center',gap:12},
  searchRow:{flexDirection:'row',alignItems:'center',gap:8},inputWrap:{flex:1,minWidth:0,minHeight:44,flexDirection:'row',alignItems:'center',gap:6,borderWidth:1,borderColor:'#D8E5F7',borderRadius:10,paddingLeft:10,paddingRight:4,backgroundColor:'#FCFDFF'},
  input:{flex:1,minWidth:0,fontFamily:Fonts.sans,fontSize:12,lineHeight:20,color:'#162A4D',paddingVertical:8},clear:{width:32,height:42,alignItems:'center',justifyContent:'center'},
  searchButton:{minHeight:44,flexDirection:'row',justifyContent:'center',alignItems:'center',gap:6,paddingHorizontal:12,borderRadius:10,backgroundColor:'#0065EF'},searchText:{fontSize:12,lineHeight:18,fontWeight:'700',color:'#FFFFFF'},
  searchIconButton:{width:44,paddingHorizontal:0,flexShrink:0},
  suggestions:{borderWidth:1,borderColor:'#DFEAF7',borderRadius:12,overflow:'hidden'},suggestion:{minHeight:48,padding:12,flexDirection:'row',alignItems:'center',gap:8,borderBottomWidth:1,borderBottomColor:'#EEF3F9'},suggestionText:{flex:1,fontSize:13,lineHeight:21},
  map:{overflow:'hidden',borderRadius:16,backgroundColor:'#EFF4F8'},
  mapStatus:{position:'absolute',left:8,right:8,bottom:8,borderRadius:8,padding:8,backgroundColor:'#FFFFFFEB'},mapStatusText:{fontSize:11,lineHeight:17,color:'#526D8C'},
  tip:{flexDirection:'row',alignItems:'center',gap:10,backgroundColor:'#EEF5FF',borderRadius:12,padding:12},tipText:{flex:1,fontSize:11,lineHeight:19,color:'#4E6C91'},
  error:{fontSize:12,lineHeight:20,color:'#B63743'},confirm:{minHeight:54,borderRadius:13,padding:12,backgroundColor:'#0062F0',flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10,marginTop:6},buttonText:{fontSize:16,lineHeight:24,fontWeight:'800',color:'#FFFFFF'},
});
