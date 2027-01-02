import { useEffect } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppIcon } from '@/components/brand/app-icon';
import { ActionButton } from '@/components/brand/action-button';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { MAX_RATING_COMMENT, RATING_LABELS, type TripRating } from './rating-model';
import { useTripRating } from './use-trip-rating';

const choices=[1,2,3,4,5] as const;
export function TripRatingCard({tripId,canRate,rating,onSaved,standalone=false,unavailableMessage}:{tripId:string;canRate:boolean;rating?:TripRating|null;onSaved?:(rating:TripRating)=>void;standalone?:boolean;unavailableMessage?:string}) {
  const theme=useTheme();
  const model=useTripRating(tripId,rating,canRate);
  useEffect(()=>{if(model.rating)onSaved?.(model.rating);},[model.rating,onSaved]);
  if(!model.rating&&!model.allowed&&!unavailableMessage)return null;
  return <View nativeID="ymo-trip-rating" style={[styles.card,{borderColor:theme.border},standalone&&styles.standalone]}>
    {!model.rating&&<ThemedText accessibilityRole="header" aria-level={2} style={[styles.heading,standalone&&styles.centered]}>{standalone?'Chuyến đi của bạn thế nào?':'Đánh giá tài xế'}</ThemedText>}
    {model.rating?<View style={styles.success}>
      <View style={styles.successIcon}><AppIcon name="check" color="#16805D" size={36}/></View>
      <View style={styles.successCopy}>
        <ThemedText accessibilityRole="header" aria-level={2} style={styles.successTitle} accessibilityLiveRegion="polite">Đã ghi nhận đánh giá</ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.successSubtitle}>Cảm ơn bạn đã chia sẻ trải nghiệm cùng YMo.</ThemedText>
      </View>
      <View style={styles.savedScore}>
        <View style={styles.starRow} accessible accessibilityLabel={model.rating.stars+' trên 5 sao'}>
          {choices.map(n=><AppIcon key={n} name={n<=model.rating!.stars?'star':'starOutline'} color={n<=model.rating!.stars?'#D97706':theme.border} size={28}/>)}
        </View>
        <ThemedText themeColor="textSecondary" style={styles.scoreLabel}>{RATING_LABELS[model.rating.stars-1]}</ThemedText>
      </View>
      {!!model.rating.comment&&<View style={[styles.savedComment,{backgroundColor:theme.background,borderColor:theme.border}]}>
        <View style={styles.commentHeading}><AppIcon name="document" size={14} color={theme.textSecondary}/><ThemedText themeColor="textSecondary" style={styles.commentLabel}>Nhận xét của bạn</ThemedText></View>
        <ThemedText style={styles.savedCommentText}>{model.rating.comment}</ThemedText>
      </View>}
    </View>:<>
      <ThemedText themeColor="textSecondary" type="small" style={standalone&&styles.centered}>Bạn hài lòng với chuyến đi này như thế nào?</ThemedText>
      <View accessibilityRole="radiogroup" accessibilityLabel="Điểm đánh giá chuyến đi" style={[styles.starRow,standalone&&styles.standaloneStars]}>
        {choices.map(n=><Pressable key={n} accessibilityRole="radio" accessibilityLabel={n+' sao'} accessibilityState={{checked:model.stars===n,disabled:model.busy}}
          disabled={model.busy} onPress={()=>model.setStars(n)} style={styles.starButton}>
          <AppIcon name={n<=model.stars?'star':'starOutline'} color={n<=model.stars?'#D97706':theme.textSecondary} size={standalone?36:32}/>
        </Pressable>)}
      </View>
      {model.stars>0&&<ThemedText style={[styles.confirmationText,standalone&&styles.centered]}>{RATING_LABELS[model.stars-1]}</ThemedText>}
      <ThemedText type="smallBold">Nhận xét (không bắt buộc)</ThemedText>
      <TextInput accessibilityLabel="Nhận xét tài xế" placeholder="Chia sẻ trải nghiệm của bạn" placeholderTextColor={theme.textSecondary} multiline
        maxLength={MAX_RATING_COMMENT} editable={!model.busy} value={model.comment} onChangeText={model.setComment}
        style={[styles.comment,{borderColor:theme.border,color:theme.text,backgroundColor:theme.background}]}/>
      <ThemedText type="small" themeColor="textSecondary" style={styles.counter}>{model.comment.length}/{MAX_RATING_COMMENT}</ThemedText>
      {!model.allowed&&!!unavailableMessage&&<ThemedText accessibilityLiveRegion="polite" style={styles.unavailable}>{unavailableMessage}</ThemedText>}
      {!!model.error&&<ThemedText accessibilityLiveRegion="polite">{model.error}</ThemedText>}
      <ActionButton label="Gửi đánh giá" disabled={!model.canSubmit} busy={model.busy} onPress={()=>void model.submit()}/>
    </>}
  </View>;
}
const styles=StyleSheet.create({
  card:{borderTopWidth:1,paddingTop:16,marginTop:8,gap:10},
  standalone:{borderTopWidth:0,paddingTop:0,marginTop:0,gap:14},centered:{textAlign:'center'},standaloneStars:{justifyContent:'center',paddingVertical:8},unavailable:{fontSize:13,lineHeight:20,color:'#657B99'},
  heading:{fontSize:18,fontWeight:'700'},starRow:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:4},
  starButton:{minHeight:44,minWidth:44,justifyContent:'center',alignItems:'center'},comment:{minHeight:92,borderWidth:1,borderRadius:12,padding:12,fontSize:16,textAlignVertical:'top'},
  counter:{textAlign:'right'},confirmationText:{fontWeight:'700',flexShrink:1},
  success:{alignItems:'center',gap:20,paddingVertical:8},successIcon:{width:64,height:64,borderRadius:32,alignItems:'center',justifyContent:'center',backgroundColor:'#E9F8F1'},
  successCopy:{alignItems:'center',gap:8,width:'100%'},successTitle:{fontSize:19,lineHeight:27,fontWeight:'700',textAlign:'center'},successSubtitle:{fontSize:13,lineHeight:21,textAlign:'center',maxWidth:280},
  savedScore:{alignItems:'center',gap:6},scoreLabel:{fontSize:12,lineHeight:18},
  savedComment:{alignSelf:'stretch',borderWidth:1,borderRadius:12,padding:14,gap:8},commentHeading:{flexDirection:'row',alignItems:'center',gap:6},commentLabel:{fontSize:11,lineHeight:17,fontWeight:'600'},savedCommentText:{fontSize:14,lineHeight:23},
});
