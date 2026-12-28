import {Image} from 'expo-image';
import {StyleSheet,View} from 'react-native';
import {ThemedText} from '@/components/themed-text';
import {AppIcon} from '@/components/brand/app-icon';
export function HomeHero({compact}:{compact:boolean}){
 return <View nativeID="ymo-home-hero" style={[s.hero,{height:compact?330:360}]}>
  <Image source={require('@/assets/home/home-hero-v2.png')} accessible={false} contentFit="cover" contentPosition={{left:compact?'64%':'50%',top:'50%'}} style={StyleSheet.absoluteFill}/>
  <View nativeID="ymo-hero-copy" style={[s.inner,{paddingHorizontal:compact?22:40,paddingTop:compact?28:36}]}>
   <ThemedText nativeID="ymo-home-heading" accessibilityRole="header" aria-level={1} style={[s.heading,{fontSize:compact?28:39,lineHeight:compact?38:49}]}>{'Đặt xe nhanh chóng\nDi chuyển an toàn\nMọi lúc, mọi nơi'}</ThemedText>
   <View style={s.underline}/>
   <View nativeID="ymo-hero-benefits" style={s.benefits}>{([
    {icon:'shield',label:'An toàn, tin cậy'},{icon:'bolt',label:'Đặt xe tức thì'},{icon:'ticket',label:'Chi phí minh bạch'},
   ] as const).map(item=><View key={item.label} style={s.benefit}><View style={s.icon}><AppIcon name={item.icon} size={20} color="#FFFFFF"/></View><ThemedText style={s.label}>{item.label}</ThemedText></View>)}</View>
  </View>
 </View>;
}
const s=StyleSheet.create({
 hero:{overflow:'hidden',backgroundColor:'#0075F5'},inner:{width:'100%',maxWidth:1200,alignSelf:'center'},heading:{fontWeight:'800',color:'#FFFFFF',letterSpacing:-0.8,maxWidth:520},
 underline:{width:94,height:4,borderRadius:2,backgroundColor:'#38E3EF',marginLeft:190,marginTop:4},benefits:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:16,marginTop:18,maxWidth:510},
 benefit:{flexDirection:'row',alignItems:'center',gap:7},icon:{width:31,height:31,borderRadius:16,backgroundColor:'#FFFFFF2B',alignItems:'center',justifyContent:'center'},label:{fontSize:11,lineHeight:18,fontWeight:'700',color:'#FFFFFF'},
});
