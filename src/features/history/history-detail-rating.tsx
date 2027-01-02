import {Pressable,StyleSheet,View} from 'react-native';
import {AppIcon} from '@/components/brand/app-icon';
import {ThemedText as Text} from '@/components/themed-text';
import {RATING_LABELS,type TripRating} from '../trips/rating-model';
import {DetailSectionTitle} from './history-detail-sections';

export function HistoryDetailRating({rating,canRate,onPress}:{rating:TripRating|null;canRate:boolean;onPress:()=>void}){
  if(rating)return <View nativeID="ymo-history-detail-rating" style={s.root}>
    <DetailSectionTitle icon="info">Đánh giá chuyến đi</DetailSectionTitle>
    <View style={[s.row,s.savedRow]}>
      <View accessible style={s.stars} accessibilityLabel={rating.stars+' trên 5 sao'}>{[1,2,3,4,5].map(star=><AppIcon key={star} name={star<=rating.stars?'star':'starOutline'} color="#FFB000" size={20}/>)}</View>
      <View style={[s.tag,{backgroundColor:rating.stars>=4?'#E1F9E9':'#FFF3DB'}]}><Text style={[s.tagText,{color:rating.stars>=4?'#07833E':'#906513'}]}>{RATING_LABELS[rating.stars-1]}</Text></View>
    </View>
    {!!rating.comment&&<View style={s.comment}><Text style={s.commentLabel}>Nhận xét của bạn</Text><Text style={s.commentText}>{rating.comment}</Text></View>}
  </View>;
  return <View nativeID="ymo-history-detail-rating" style={s.root}>
    <DetailSectionTitle icon="info">Đánh giá chuyến đi</DetailSectionTitle>
    <View style={s.row}>
      <Text style={s.prompt}>{canRate?'Chia sẻ trải nghiệm của bạn':'Chưa có đánh giá'}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Đánh giá chuyến đi" onPress={onPress} hitSlop={6} style={({pressed})=>[s.rateButton,{opacity:pressed?0.65:1}]}>
        <AppIcon name="starOutline" size={14} color="#0065FF"/><Text style={s.rateText}>Đánh giá</Text>
      </Pressable>
    </View>
  </View>;
}
const s=StyleSheet.create({root:{gap:9},row:{flexDirection:'row',alignItems:'center',gap:8,paddingLeft:28},savedRow:{flexWrap:'wrap'},stars:{flexDirection:'row',gap:1},tag:{paddingHorizontal:8,paddingVertical:3,borderRadius:12,flexShrink:1},tagText:{fontSize:10,lineHeight:15,fontWeight:'700'},prompt:{flex:1,fontSize:12,lineHeight:19,color:'#657B99'},rateButton:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:5,minHeight:30,paddingHorizontal:10,borderWidth:1,borderColor:'#0065FF',borderRadius:6},rateText:{fontSize:12,lineHeight:18,fontWeight:'600',color:'#0065FF'},comment:{marginLeft:28,padding:12,gap:6,borderRadius:8,backgroundColor:'#F4F7FB'},commentLabel:{fontSize:11,lineHeight:17,fontWeight:'600',color:'#657B99'},commentText:{fontSize:13,lineHeight:21,color:'#173359'}});
