import { useEffect } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppIcon } from '@/components/brand/app-icon';
import { ActionButton } from '@/components/brand/action-button';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { MAX_RATING_COMMENT, type TripRating } from './rating-model';
import { useTripRating } from './use-trip-rating';

const choices=[1,2,3,4,5] as const;
const labels=['Rất không hài lòng','Không hài lòng','Bình thường','Hài lòng','Rất hài lòng'];
export function TripRatingCard({tripId,canRate,rating,onSaved}:{tripId:string;canRate:boolean;rating?:TripRating|null;onSaved?:(rating:TripRating)=>void}) {
  const theme=useTheme();
  const model=useTripRating(tripId,rating,canRate);
  useEffect(()=>{if(model.rating)onSaved?.(model.rating);},[model.rating,onSaved]);
  if(!model.rating&&!model.allowed)return null;
  return <View nativeID="ymo-trip-rating" style={[styles.card,{borderColor:theme.border}]}>
    <ThemedText accessibilityRole="header" style={styles.heading}>{model.rating?'Đánh giá của bạn':'Đánh giá tài xế'}</ThemedText>
    {model.rating?<>
      <View style={styles.confirmation}>
        <AppIcon name="check" color="#16805D" size={22}/>
        <ThemedText style={styles.confirmationText} accessibilityLiveRegion="polite">Đã ghi nhận đánh giá</ThemedText>
      </View>
      <View style={styles.starRow} accessibilityLabel={model.rating.stars+' trên 5 sao'}>
        {choices.map(n=><AppIcon key={n} name={n<=model.rating!.stars?'star':'starOutline'} color={n<=model.rating!.stars?'#D97706':theme.textSecondary} size={27}/>)}
        <ThemedText style={styles.confirmationText}>{model.rating.stars}/5</ThemedText>
      </View>
      {!!model.rating.comment&&<ThemedText>{model.rating.comment}</ThemedText>}
    </>:<>
      <ThemedText themeColor="textSecondary" type="small">Bạn hài lòng với chuyến đi này như thế nào?</ThemedText>
      <View style={styles.starRow}>
        {choices.map(n=><Pressable key={n} accessibilityRole="radio" accessibilityLabel={n+' sao'} accessibilityState={{checked:model.stars===n,disabled:model.busy}}
          disabled={model.busy} onPress={()=>model.setStars(n)} style={styles.starButton}>
          <AppIcon name={n<=model.stars?'star':'starOutline'} color={n<=model.stars?'#D97706':theme.textSecondary} size={32}/>
        </Pressable>)}
      </View>
      {model.stars>0&&<ThemedText style={styles.confirmationText}>{labels[model.stars-1]}</ThemedText>}
      <ThemedText type="smallBold">Nhận xét (không bắt buộc)</ThemedText>
      <TextInput accessibilityLabel="Nhận xét tài xế" placeholder="Chia sẻ trải nghiệm của bạn" placeholderTextColor={theme.textSecondary} multiline
        maxLength={MAX_RATING_COMMENT} editable={!model.busy} value={model.comment} onChangeText={model.setComment}
        style={[styles.comment,{borderColor:theme.border,color:theme.text,backgroundColor:theme.background}]}/>
      <ThemedText type="small" themeColor="textSecondary" style={styles.counter}>{model.comment.length}/{MAX_RATING_COMMENT}</ThemedText>
      {!!model.error&&<ThemedText accessibilityLiveRegion="polite">{model.error}</ThemedText>}
      <ActionButton label="Gửi đánh giá" disabled={!model.canSubmit} busy={model.busy} onPress={()=>void model.submit()}/>
    </>}
  </View>;
}
const styles=StyleSheet.create({
  card:{borderTopWidth:1,paddingTop:16,marginTop:8,gap:10},
  heading:{fontSize:18,fontWeight:'700'},starRow:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:4},
  starButton:{minHeight:44,minWidth:44,justifyContent:'center',alignItems:'center'},comment:{minHeight:92,borderWidth:1,borderRadius:12,padding:12,fontSize:16,textAlignVertical:'top'},
  counter:{textAlign:'right'},confirmation:{flexDirection:'row',gap:8,alignItems:'center'},confirmationText:{fontWeight:'700',flexShrink:1},
});
