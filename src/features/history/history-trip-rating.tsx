import {useEffect,useMemo,useState} from 'react';
import {BackHandler,KeyboardAvoidingView,Platform,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {AppIcon} from '@/components/brand/app-icon';
import {DetailModal} from '@/components/brand/detail-modal';
import {FeedbackState} from '@/components/brand/feedback-state';
import {ThemedText} from '@/components/themed-text';
import {useLayoutMode} from '@/hooks/use-layout-mode';
import {useSession} from '../session/session-provider';
import {TripRatingCard} from '../trips/trip-rating-card';
import type {TripRating} from '../trips/rating-model';
import {createHistoryClient} from './history-client';
import {historyDetailPresentation} from './history-detail-model';
import type {HistoryDetail} from './history-model';

export function HistoryTripRating({tripId,detail,onClose,onSaved}:{tripId:string;detail?:HistoryDetail;onClose:()=>void;onSaved?:(rating:TripRating)=>void}){
  const {request}=useSession();
  const {compact}=useLayoutMode();
  const client=useMemo(()=>createHistoryClient(request),[request]);
  const [loaded,setLoaded]=useState<HistoryDetail|null>(null);
  const [failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0);
  useEffect(()=>{
    if(detail)return;
    const controller=new AbortController();
    client.detail(tripId,controller.signal).then(result=>{
      if(!controller.signal.aborted)setLoaded(result);
    }).catch(()=>{if(!controller.signal.aborted)setFailed(true);});
    return()=>controller.abort();
  },[client,tripId,attempt,detail]);
  useEffect(()=>{
    if(!compact||Platform.OS==='web')return;
    const listener=BackHandler.addEventListener('hardwareBackPress',()=>{onClose();return true;});
    return()=>listener.remove();
  },[compact,onClose]);
  const current=detail??loaded;
  const model=current?historyDetailPresentation(current.trip):null;
  const content=failed?<FeedbackState kind="error" title="Chưa tải được đánh giá" description="Vui lòng thử lại." actionLabel="Thử lại" onAction={()=>{setFailed(false);setAttempt(value=>value+1);}}/>
      :!model?<FeedbackState kind="loading" title="Đang tải đánh giá" description="Vui lòng chờ trong giây lát."/>
      :<View style={s.form}>
        <View style={s.trip}><AppIcon name="car" size={22} color="#0878FF"/><ThemedText style={s.tripCode}>{current!.trip.tripCode}</ThemedText></View>
        <TripRatingCard tripId={tripId} canRate={model.canRate} rating={model.rating} onSaved={onSaved} standalone
          unavailableMessage={!model.paid||!current!.trip.receipt?.paidAt?'Bạn có thể gửi đánh giá sau khi thanh toán chuyến đi được xác nhận.':'Tính năng gửi đánh giá hiện chưa khả dụng. Vui lòng thử lại sau.'}/>
      </View>;
  if(!compact)return <DetailModal visible title="Đánh giá chuyến đi" onClose={onClose}>{content}</DetailModal>;
  return <SafeAreaView nativeID="ymo-trip-rating-page" role="main" edges={['top','left','right','bottom']} style={s.page}>
    <StatusBar style="dark"/>
    <View style={s.header}><Pressable accessibilityRole="button" accessibilityLabel="Quay lại chuyến đi" onPress={onClose} style={s.back}><AppIcon name="back" size={22} color="#173359"/></Pressable><ThemedText accessibilityRole="header" aria-level={1} style={s.title}>Đánh giá chuyến đi</ThemedText></View>
    <KeyboardAvoidingView style={s.keyboard} behavior={Platform.OS==='ios'?'padding':undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={s.body}>{content}</ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
const s=StyleSheet.create({
  page:{flex:1,width:'100%',backgroundColor:'#EEF5FF'},keyboard:{flex:1},header:{flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:12,paddingVertical:10,backgroundColor:'#FFFFFF',borderBottomWidth:1,borderBottomColor:'#E2EEFB'},back:{width:44,height:44,alignItems:'center',justifyContent:'center'},title:{fontSize:20,lineHeight:28,fontWeight:'700',color:'#173359',flex:1},body:{padding:16,paddingBottom:32},form:{backgroundColor:'#FFFFFF',borderRadius:16,padding:16,gap:20},trip:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},tripCode:{fontSize:14,lineHeight:20,fontWeight:'600',color:'#657B99'},
});
