import {useEffect,useState} from 'react';
import {Image} from 'expo-image';
import {StyleSheet,View} from 'react-native';
import {AppIcon} from '@/components/brand/app-icon';
import {ThemedText as Text} from '@/components/themed-text';
import {useSession} from '../session/session-provider';
import type {AssignedDriver} from '../trips/trip-client';
import {readDriverAvatar} from '../trips/driver-avatar-client';

export function HistoryDriverAvatar({tripId,driver}:{tripId:string;driver:AssignedDriver|null}){
  const {state,request}=useSession();
  const owner=state.status==='active'?JSON.stringify([state.identity,state.expiresAt]):null;
  const key=JSON.stringify([owner,tripId,driver?.name,driver?.licensePlate,driver?.hasAvatar]);
  const [photo,setPhoto]=useState<{key:string;uri:string}|null>(null),[failed,setFailed]=useState<string|null>(null);
  useEffect(()=>{
    if(!owner||!driver?.hasAvatar)return;
    const controller=new AbortController();
    void readDriverAvatar(request,tripId,controller.signal).then(uri=>{
      if(!controller.signal.aborted)setPhoto({key,uri});
    }).catch(()=>{});
    return()=>controller.abort();
  },[key,owner,driver?.hasAvatar,request,tripId]);
  const uri=photo?.key===key&&failed!==key?photo.uri:null;
  const initials=driver?.name?.trim().split(/\s+/).slice(-2).map(name=>name[0]).join('');
  return <View testID="history-driver-avatar" style={s.avatar}>
    {uri?<Image accessibilityLabel="Ảnh tài xế" source={{uri}} contentFit="cover" cachePolicy="none" recyclingKey={key} style={s.image} onError={()=>setFailed(key)}/>:initials?<Text style={s.initials}>{initials}</Text>:<AppIcon name="person" size={28} color="#067A49"/>}
  </View>;
}
const s=StyleSheet.create({
  avatar:{width:42,height:42,borderRadius:21,backgroundColor:'#E5F6EC',alignItems:'center',justifyContent:'center',overflow:'hidden'},
  image:{width:42,height:42,borderRadius:21},initials:{fontSize:15,lineHeight:22,fontWeight:'800',color:'#067A49'},
});
