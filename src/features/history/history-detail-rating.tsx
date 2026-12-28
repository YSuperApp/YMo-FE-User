import {Pressable,StyleSheet,View} from 'react-native';
import {AppIcon} from '@/components/brand/app-icon';
import {ThemedText as Text} from '@/components/themed-text';
import type {TripRating} from '../trips/rating-model';
import {DetailSectionTitle} from './history-detail-sections';

export function HistoryDetailRating({rating,canRate,onPress}:{rating:TripRating|null;canRate:boolean;onPress:()=>void}){
  const label=rating?['Không hài lòng','Chưa hài lòng','Bình thường','Hài lòng','Tuyệt vời!'][rating.stars-1]:null;
  const disabled=!rating&&!canRate;
  return <Pressable nativeID="ymo-history-detail-rating" accessibilityRole="button" accessibilityLabel="Đánh giá chuyến đi" disabled={disabled} accessibilityState={{disabled}} onPress={onPress} style={s.root}>
    <DetailSectionTitle icon="info">Đánh giá chuyến đi</DetailSectionTitle>
    <View style={s.row}>{rating?<><View style={s.stars} accessibilityLabel={rating.stars+' trên 5 sao'}>{[1,2,3,4,5].map(star=><AppIcon key={star} name={star<=rating.stars?'star':'starOutline'} color="#FFB000" size={20}/>)}</View><View style={[s.tag,{backgroundColor:rating.stars>=4?'#E1F9E9':'#FFF3DB'}]}><Text style={[s.tagText,{color:rating.stars>=4?'#07833E':'#906513'}]}>{label}</Text></View></>:<Text style={s.prompt}>{canRate?'Chia sẻ trải nghiệm của bạn':'Chưa có đánh giá'}</Text>}{!disabled&&<AppIcon name="chevron" size={20} color="#0065FF"/>}</View>
  </Pressable>;
}
const s=StyleSheet.create({root:{gap:9},row:{flexDirection:'row',alignItems:'center',gap:8,paddingLeft:28},stars:{flexDirection:'row',gap:1,flexShrink:1},tag:{paddingHorizontal:8,paddingVertical:3,borderRadius:12,flexShrink:1},tagText:{fontSize:10,lineHeight:15,fontWeight:'700'},prompt:{flex:1,fontSize:12,lineHeight:19,color:'#657B99'}});
