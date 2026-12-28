import {useState,type ReactNode} from 'react';
import {Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {StatusBar} from 'expo-status-bar';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AppIcon,type AppIconName} from '@/components/brand/app-icon';
import {DetailModal} from '@/components/brand/detail-modal';
import {ThemedText as Text} from '@/components/themed-text';
import {useLayoutMode} from '@/hooks/use-layout-mode';
import type {JourneyDraft} from '../booking/booking-model';
import {SupportPanel} from '../support/support-panel';
import {TripRatingCard} from '../trips/trip-rating-card';
import type {TripRating} from '../trips/rating-model';
import {historyRebookDraft,type HistoryDetail} from './history-model';
import {historyDetailPresentation} from './history-detail-model';
import {HistoryDetailBanner} from './history-detail-banner';
import {DetailIdentity,DetailStops,DetailTripInfo,DetailCancellation,DetailPayment,DetailDriver,DetailNotice} from './history-detail-sections';
import {HistoryDetailRating} from './history-detail-rating';

function DetailAction({label,icon,primary=false,disabled=false,onPress}:{label:string;icon:AppIconName;primary?:boolean;disabled?:boolean;onPress:()=>void}){
  return <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{disabled}} onPress={onPress} style={({pressed})=>[s.action,primary&&s.primaryAction,{opacity:disabled?0.45:pressed?0.8:1}]}><AppIcon name={icon} size={19} color={primary?'#FFFFFF':'#0065FF'}/><Text style={[s.actionText,primary&&s.primaryActionText]}>{label}</Text>{primary&&<AppIcon name="forward" size={18} color="#FFFFFF"/>}</Pressable>;
}
function Card({children}:{children:ReactNode}){return <View style={[s.card,s.mobileCard]}>{children}</View>;}
export function HistoryTripDetail({detail,onRebook,onBack}:{detail:HistoryDetail;onRebook:(draft:JourneyDraft)=>void;onBack:()=>void}){
  const {trip}=detail,{wide}=useLayoutMode(),insets=useSafeAreaInsets();
  const model=historyDetailPresentation(trip),draft=historyRebookDraft(detail);
  const [dialog,setDialog]=useState<'rating'|'support'|null>(null),[savedRating,setSavedRating]=useState<TripRating|null>(null);
  const rating=model.rating??savedRating,canRate=model.canRate&&!rating;
  const ratingPanel=<HistoryDetailRating rating={rating} canRate={canRate} onPress={()=>setDialog('rating')}/>;
  function actions(support=true){return <View style={s.actions}>
    <DetailAction label="Đặt lại chuyến" icon="car" primary disabled={!draft} onPress={()=>{if(draft)onRebook(draft);}}/>
    {support&&<DetailAction label="Hỗ trợ chuyến đi" icon="support" onPress={()=>setDialog('support')}/>}
    {!draft&&<Text style={s.unavailable}>Chưa đủ thông tin điểm đón và điểm đến để đặt lại.</Text>}
  </View>;}
  return <View nativeID="ymo-history-detail-screen" style={s.root}>
    {!wide&&<><StatusBar style="light"/><HistoryDetailBanner wide={false} onBack={onBack}/></>}
    <ScrollView nativeID="ymo-history-detail-page" style={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{paddingBottom:Math.max(wide?28:16,insets.bottom+12)}}>
      {wide&&<HistoryDetailBanner wide onBack={onBack}/>}
      <View nativeID="ymo-history-detail-workspace" style={[s.workspace,{flexDirection:wide?'row':'column',marginTop:wide?-40:8,paddingHorizontal:wide?16:8,gap:wide?16:10}]}>
        {wide?<>
          <View nativeID="ymo-history-detail-primary" style={[s.card,s.primaryPanel]}>
            <DetailIdentity trip={trip}/><DetailStops trip={trip}/><View style={s.divider}/><DetailTripInfo trip={trip}/>
            {model.cancelled&&<><View style={s.divider}/><DetailCancellation trip={trip}/></>}
            <View style={s.notice}><DetailNotice trip={trip}/></View>
          </View>
          <View nativeID="ymo-history-detail-secondary" style={[s.card,s.secondaryPanel]}>
            <DetailPayment trip={trip}/>
            {model.completed?<><View style={s.divider}/><DetailDriver trip={trip}/><View style={s.divider}/>{ratingPanel}</>:<Pressable accessibilityRole="button" accessibilityLabel="Hỗ trợ chuyến đi" onPress={()=>setDialog('support')} style={s.supportTile}><AppIcon name="support" size={29} color="#0065FF"/><View style={s.supportCopy}><Text style={s.supportTitle}>Hỗ trợ chuyến đi</Text><Text style={s.supportDescription}>Cần trợ giúp về chuyến đi này? Liên hệ với YMo.</Text></View><AppIcon name="chevron" size={19} color="#0065FF"/></Pressable>}
            {actions(model.completed)}
          </View>
        </>:<>
          <Card><DetailIdentity trip={trip}/><DetailStops trip={trip}/></Card>
          <Card><DetailTripInfo trip={trip}/></Card>
          <Card><DetailPayment trip={trip}/></Card>
          {model.cancelled&&<Card><DetailCancellation trip={trip}/></Card>}
          {model.completed&&<><Card><DetailDriver trip={trip}/></Card><Card>{ratingPanel}</Card></>}
          {actions()}
        </>}
      </View>
    </ScrollView>
    {dialog&&<DetailModal visible title={dialog==='rating'?'Đánh giá chuyến đi':'Hỗ trợ chuyến đi'} onClose={()=>setDialog(null)}>
      {dialog==='rating'?<TripRatingCard tripId={trip.id} canRate={canRate} rating={rating} onSaved={setSavedRating}/>:<SupportPanel trip={trip}/>}
    </DetailModal>}
  </View>;
}
const s=StyleSheet.create({
  root:{flex:1,width:'100%',backgroundColor:'#EAF4FF'},scroll:{flex:1},workspace:{width:'100%',maxWidth:1120,alignSelf:'center',alignItems:'stretch'},
  card:{backgroundColor:'#FFFFFF',borderRadius:18,padding:18,borderWidth:1,borderColor:'#E2EEFB',gap:16,boxShadow:'0 6px 20px #2E79C50D'},mobileCard:{borderRadius:12,padding:12,gap:14},primaryPanel:{flex:1.25,minWidth:0},secondaryPanel:{flex:0.9,minWidth:0},
  divider:{height:1,backgroundColor:'#E1EBF8'},notice:{marginTop:'auto',paddingTop:10},actions:{gap:8,marginTop:2},
  action:{minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7,borderWidth:1,borderColor:'#4488FF',borderRadius:10,paddingHorizontal:12,paddingVertical:8,backgroundColor:'#FFFFFF'},primaryAction:{backgroundColor:'#0065FF',borderColor:'#0065FF'},actionText:{fontSize:13,lineHeight:20,fontWeight:'800',color:'#0065FF'},primaryActionText:{color:'#FFFFFF'},unavailable:{fontSize:11,lineHeight:17,color:'#657B99',textAlign:'center'},
  supportTile:{flexDirection:'row',alignItems:'center',gap:10,padding:12,backgroundColor:'#F0F6FF',borderRadius:12,minHeight:72},supportCopy:{flex:1,minWidth:0,gap:2},supportTitle:{fontSize:13,lineHeight:20,fontWeight:'800',color:'#142441'},supportDescription:{fontSize:11,lineHeight:17,color:'#526783'},
});
