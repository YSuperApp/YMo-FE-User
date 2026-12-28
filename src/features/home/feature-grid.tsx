import {StyleSheet,View} from 'react-native';
import {ThemedText} from '@/components/themed-text';
import {AppIcon} from '@/components/brand/app-icon';
import {useLayoutMode} from '@/hooks/use-layout-mode';
const benefits=[
 {title:'An toàn',detail:'Tài xế xác thực, chuyến đi được giám sát',icon:'shield',color:'#0075FF',background:'#E4F3FF'},
 {title:'Tiết kiệm',detail:'Giá cước rõ ràng, nhiều ưu đãi hấp dẫn',icon:'coins',color:'#FF9000',background:'#FFF2DD'},
 {title:'Nhanh chóng',detail:'Kết nối tài xế gần nhất, đón bạn trong vài phút',icon:'bolt',color:'#00A4F6',background:'#E0F4FF'},
 {title:'Trợ giúp',detail:'Xem hướng dẫn và gửi phản hồi tại Tài khoản',icon:'support',color:'#8C4DFF',background:'#F0E9FF'},
] as const;
export function FeatureGrid(){
 const {wide}=useLayoutMode();
 return <View nativeID="ymo-benefit-grid" style={s.grid}>{benefits.map(item=><View key={item.title} style={[s.benefit,{flexBasis:wide?'23%':'46%'}]}>
  <View style={[s.icon,{backgroundColor:item.background}]}><AppIcon name={item.icon} size={32} color={item.color}/></View>
  <View style={s.copy}><ThemedText style={s.title}>{item.title}</ThemedText><ThemedText style={s.detail}>{item.detail}</ThemedText></View>
 </View>)}</View>;
}
const s=StyleSheet.create({grid:{flexDirection:'row',flexWrap:'wrap',gap:16},benefit:{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',gap:12,padding:16,borderRadius:20,backgroundColor:'#FFFFFF',boxShadow:'0 5px 20px #145AAF0A'},icon:{width:52,height:52,borderRadius:15,alignItems:'center',justifyContent:'center'},copy:{flex:1,minWidth:0,gap:4},title:{fontSize:15,lineHeight:22,fontWeight:'800'},detail:{fontSize:11,lineHeight:18,color:'#536B8D'}});
