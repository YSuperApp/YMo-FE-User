import {useCallback,useRef,useState,type ComponentRef} from 'react';
import {router,useFocusEffect} from 'expo-router';
import {Pressable,StyleSheet,TextInput,View} from 'react-native';
import {ThemedText} from '@/components/themed-text';
import {AppIcon} from '@/components/brand/app-icon';
import {PlaceSearchField} from '@/features/places/place-search-field';
import type {PlaceSelection} from '@/features/places/places-model';
import {usePickupFlow} from '@/features/pickup/pickup-flow-provider';
import {AppRoutes} from '@/navigation/routes';

export function HomeBookingCard({compact}:{compact:boolean}){
 const {pending,start}=usePickupFlow();
 const [destination,setDestination]=useState(''),[place,setPlace]=useState<PlaceSelection|undefined>(),[error,setError]=useState('');
 const input=useRef<ComponentRef<typeof TextInput>>(null);
 useFocusEffect(useCallback(()=>{if(pending){setDestination(pending.destination);setPlace(pending.destinationPlace);}setError('');},[pending]));
 function next(){
  if(!start(destination,place)){setError('Vui lòng nhập điểm đến của bạn.');input.current?.focus();return;}
  setError('');router.push(AppRoutes.pickup.href);
 }
 return <View nativeID="ymo-destination-card" style={s.card}>
  <View style={[s.row,compact&&s.compactRow]}>
   <View style={s.destination}><AppIcon name="pin" size={25} color="#0075FF"/>
    <View style={{flex:1,minWidth:0}}><PlaceSearchField nativeID="ymo-home-destination" label="Bạn muốn đi đâu?" floatingLabel={false} borderless value={destination} selectedPlace={place} onPlaceSelected={setPlace}
     showLocationAction={false} showMapAction={false} inputRef={input} placeholder="Bạn muốn đi đâu?" maxLength={200} returnKeyType="search"
     onChangeText={value=>{setDestination(value);setPlace(undefined);setError('');}} onSubmitEditing={next}/></View>
   </View>
   <Pressable nativeID="ymo-destination-submit" accessibilityRole="button" onPress={next} style={({pressed})=>[s.button,{opacity:pressed?0.85:1}]}>
    <AppIcon name="car" size={22} color="#FFFFFF"/><ThemedText style={s.buttonText}>Đặt xe ngay</ThemedText><AppIcon name="forward" color="#FFFFFF" size={20}/>
   </Pressable>
  </View>
  {!!error&&<ThemedText accessibilityLiveRegion="polite" style={s.error}>{error}</ThemedText>}
 </View>;
}
const s=StyleSheet.create({
 card:{width:'100%',maxWidth:960,alignSelf:'center',marginTop:-48,borderRadius:24,backgroundColor:'#FFFFFF',padding:16,gap:8,boxShadow:'0 8px 28px #0A65C51C'},
 row:{flexDirection:'row',alignItems:'center',gap:14},compactRow:{flexDirection:'column',alignItems:'stretch',gap:10},
 destination:{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',gap:10,borderWidth:1,borderColor:'#DAE7F8',borderRadius:17,paddingHorizontal:10,backgroundColor:'#FCFDFF'},
 button:{minHeight:54,paddingHorizontal:22,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,borderRadius:16,backgroundColor:'#0060EB'},
 buttonText:{color:'#FFFFFF',fontSize:15,lineHeight:23,fontWeight:'800'},error:{fontSize:12,lineHeight:20,color:'#B63743',paddingHorizontal:6},
});
