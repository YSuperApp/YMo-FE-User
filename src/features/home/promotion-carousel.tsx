import {useState} from 'react';
import {Image} from 'expo-image';
import {Pressable,StyleSheet,View} from 'react-native';
import {ThemedText} from '@/components/themed-text';
import {AppIcon} from '@/components/brand/app-icon';
import {DetailModal} from '@/components/brand/detail-modal';
export function PromotionCarousel({compact}:{compact:boolean}){
 const [open,setOpen]=useState(false);
 return <>
  <View nativeID="ymo-home-promotion" style={[s.banner,compact&&{minHeight:206}]}>
   <Image source={require('@/assets/home/promotion-gift.png')} accessible={false} contentFit="contain" style={[s.art,compact&&{width:160,height:112,right:0,bottom:0}]}/>
   <View style={[s.copy,compact&&{maxWidth:'100%',padding:20,paddingBottom:104}]}>
    <ThemedText accessibilityRole="header" aria-level={2} style={[s.title,compact&&{fontSize:21,lineHeight:29}]}>Ưu đãi cho chuyến đi đầu tiên</ThemedText>
    <ThemedText style={s.detail}>Ưu đãi lên đến 50% dành cho người dùng mới</ThemedText>
    <Pressable accessibilityRole="button" onPress={()=>setOpen(true)} style={s.button}><ThemedText style={s.buttonText}>Nhận ưu đãi ngay</ThemedText><AppIcon name="forward" color="#FFFFFF" size={17}/></Pressable>
   </View>
  </View>
  <DetailModal visible={open} title="Ưu đãi cho chuyến đi đầu tiên" onClose={()=>setOpen(false)}><AppIcon name="ticket" color="#FF9000" size={42}/><ThemedText>Thông tin và điều kiện áp dụng ưu đãi sẽ được cập nhật khi dịch vụ đặt xe ra mắt. Ưu đãi chưa được áp dụng vào giá chuyến đi hiện tại.</ThemedText></DetailModal>
 </>;
}
const s=StyleSheet.create({banner:{minHeight:158,borderRadius:22,backgroundColor:'#C9EDFF',overflow:'hidden'},art:{position:'absolute',right:30,bottom:0,width:340,height:162},copy:{padding:26,maxWidth:'65%',gap:7},title:{fontSize:26,lineHeight:36,fontWeight:'800',color:'#123269',letterSpacing:-0.5},detail:{fontSize:13,lineHeight:21,color:'#35567D'},button:{alignSelf:'flex-start',minHeight:36,paddingHorizontal:17,marginTop:4,borderRadius:20,backgroundColor:'#0065EF',flexDirection:'row',alignItems:'center',gap:7},buttonText:{fontSize:12,lineHeight:19,fontWeight:'700',color:'#FFFFFF'}});
