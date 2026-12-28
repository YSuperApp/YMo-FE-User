import {useEffect} from 'react';
import {MapCanvas} from '@/features/maps/map-canvas';
import type {MapCanvasProps} from '@/features/maps/map-model';
import {StyleSheet,View} from 'react-native';
import {AppIcon} from '@/components/brand/app-icon';
export type PickupMapProps=MapCanvasProps&{onInteractiveChange:(interactive:boolean)=>void};
export function PickupMap({onInteractiveChange,...props}:PickupMapProps){
  useEffect(()=>onInteractiveChange(true),[onInteractiveChange]);
  return <View style={StyleSheet.absoluteFill}><MapCanvas {...props} centerPinSelection/>
    <View pointerEvents="none" style={{position:'absolute',left:'50%',top:'50%',width:44,height:44,transform:[{translateX:-22},{translateY:-44}]}}><AppIcon name="pin" size={44} color={props.point?'#0075FF':'#7892B0'}/></View>
  </View>;
}
