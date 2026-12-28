import {Image} from 'expo-image';
import {Pressable,StyleSheet,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AppIcon} from '@/components/brand/app-icon';
import {ThemedText as Text} from '@/components/themed-text';

export function HistoryDetailBanner({wide,onBack}:{wide:boolean;onBack:()=>void}){
  const insets=useSafeAreaInsets();
  return <View nativeID="ymo-history-detail-titlebar" style={[s.banner,{height:wide?148:56+insets.top}]}>
    <View style={s.inner}>
      {wide&&<Image nativeID="ymo-history-detail-art" source={require('@/assets/booking/booking-banner.png')} contentFit="contain" style={s.art} accessible={false}/>}
      <View style={[s.row,{paddingTop:wide?22:8+insets.top,paddingHorizontal:wide?24:10}]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại lịch sử" onPress={onBack} style={[s.back,wide&&s.desktopBack]}><AppIcon name="back" size={wide?25:22} color="#FFFFFF"/></Pressable>
        <View style={s.copy}><Text accessibilityRole="header" aria-level={1} style={[s.title,!wide&&s.mobileTitle]}>Chi tiết chuyến đi</Text>{wide&&<Text style={s.subtitle}>Thông tin chi tiết về chuyến đi của bạn</Text>}</View>
      </View>
    </View>
  </View>;
}
const s=StyleSheet.create({
  banner:{backgroundColor:'#0477FA',overflow:'hidden'},inner:{width:'100%',maxWidth:1120,alignSelf:'center',height:'100%'},
  art:{position:'absolute',right:-12,top:-62,width:590,height:200},row:{flexDirection:'row',alignItems:'center',gap:12},back:{width:40,height:40,alignItems:'center',justifyContent:'center',borderRadius:10},desktopBack:{backgroundColor:'#FFFFFF2E'},
  copy:{flex:1,minWidth:0,gap:3},title:{fontSize:28,lineHeight:36,fontWeight:'800',color:'#FFFFFF',letterSpacing:-0.5},mobileTitle:{fontSize:18,lineHeight:26,letterSpacing:0},subtitle:{fontSize:12,lineHeight:19,color:'#F2F8FF'},
});
