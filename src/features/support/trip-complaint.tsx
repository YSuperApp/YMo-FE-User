import {useEffect,useState} from 'react';
import {BackHandler,KeyboardAvoidingView,Modal,Platform,Pressable,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {AppIcon} from '@/components/brand/app-icon';
import {ThemedText as Text} from '@/components/themed-text';
import {AnchoredOverlayHost,AnchoredOverlayScrollView} from '@/components/brand/anchored-overlay';
import {ComplaintForm} from './complaint-form';
import {complaintStyles as s} from './complaint-styles';
import type {TripRequestMode} from './complaint-model';

function ComplaintHeader({page,onClose,mode,busy}:{page:boolean;onClose:()=>void;mode:TripRequestMode;busy:boolean}){
  const support=mode==='support';
  return <View style={[s.header,page&&s.mobileHeader]}>
    {!page&&<View pointerEvents="none" aria-hidden style={s.artwork}><View style={s.artGlow}/><View style={s.artCar}><AppIcon name="car" size={70} color="#1683FF"/></View><View style={s.clipboard}><View style={s.clip}/><AppIcon name="document" size={34} color="#1683FF"/></View><View style={s.artWarning}><AppIcon name="alert" size={34} color="#FFB800"/></View></View>}
    {page?<Pressable accessibilityRole="button" accessibilityLabel="Quay lại chi tiết chuyến đi" disabled={busy} accessibilityState={{disabled:busy}} onPress={onClose} style={[s.close,busy&&s.disabled]}><AppIcon name="back" size={22} color="#173359"/></Pressable>:<View style={s.headerIcon}><AppIcon name={support?'support':'complaint'} size={29} color="#1283FF"/></View>}
    <View style={s.headingCopy}><Text accessibilityRole="header" aria-level={page?1:2} style={s.heading}>{support?'Hỗ trợ chuyến đi':'Khiếu nại chuyến đi'}</Text><Text style={s.subtitle}>{support?'YMo sẵn sàng giải đáp và hỗ trợ chuyến đi của bạn':'Gửi phản hồi về vấn đề bạn gặp phải trong chuyến đi'}</Text></View>
    {!page&&<Pressable accessibilityRole="button" accessibilityLabel={support?'Đóng hỗ trợ':'Đóng khiếu nại'} disabled={busy} accessibilityState={{disabled:busy}} onPress={onClose} style={[s.close,busy&&s.disabled]}><AppIcon name="close" size={19} color="#173359"/></Pressable>}
  </View>;
}

export function TripComplaint({page=false,fullscreenModal=false,onClose,mode='complaint',tripId=null}:{page?:boolean;fullscreenModal?:boolean;onClose:()=>void;mode?:TripRequestMode;tripId?:string|null}){
  const [busy,setBusy]=useState(false);
  const close=()=>{if(!busy)onClose();};
  const support=mode==='support',title=support?'Hỗ trợ chuyến đi':'Khiếu nại chuyến đi';
  useEffect(()=>{
    if(!page||Platform.OS==='web')return;
    const listener=BackHandler.addEventListener('hardwareBackPress',()=>{if(!busy)onClose();return true;});
    return()=>listener.remove();
  },[page,onClose,busy]);
  const content=<>
    <ComplaintHeader page={page} onClose={close} mode={mode} busy={busy}/>
    <AnchoredOverlayScrollView style={page?s.page:s.scroll} contentContainerStyle={[s.body,page&&s.mobileBody]} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false}>
      <ComplaintForm key={`${mode}:${tripId??'general'}`} onClose={close} mode={mode} tripId={tripId} onBusyChange={setBusy}/>
    </AnchoredOverlayScrollView>
  </>;
  if(page){const screen=<SafeAreaView nativeID={support?'ymo-trip-support-page':'ymo-complaint-page'} role="main" accessibilityLabel={title} edges={['top','left','right','bottom']} style={s.page}>
    <StatusBar style="dark"/><KeyboardAvoidingView style={s.keyboard} behavior={Platform.OS==='ios'?'padding':undefined}><AnchoredOverlayHost>{content}</AnchoredOverlayHost></KeyboardAvoidingView>
  </SafeAreaView>;return fullscreenModal?<Modal visible animationType="slide" onRequestClose={close} aria-label={title}>{screen}</Modal>:screen;}
  return <Modal visible transparent animationType="fade" onRequestClose={close} aria-label={title}>
    <SafeAreaView style={s.backdrop}>
      <AnchoredOverlayHost style={{justifyContent:'center',alignItems:'center'}}>
      <Pressable accessibilityRole="button" accessibilityLabel={support?'Đóng hỗ trợ từ nền':'Đóng khiếu nại từ nền'} disabled={busy} onPress={close} style={{position:'absolute',top:0,left:0,right:0,bottom:0}}/>
      <View nativeID={support?'ymo-trip-support-dialog':'ymo-complaint-dialog'} accessibilityViewIsModal style={s.dialog}>{content}</View>
      </AnchoredOverlayHost>
    </SafeAreaView>
  </Modal>;
}
