import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppIcon } from '@/components/brand/app-icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { MapCanvas, MapSupportsPointSelection } from '../maps/map-canvas';
import type { MapStatus } from '../maps/map-model';
import type { CustomerTrip } from './trip-client';
import { isTrackingStage, trackingPresentation } from './tracking-presentation';
import { RawDriverMap, useRawDriverMapAvailable } from './raw-driver-map';

const ignoreSelection=()=>{};
export function TripTrackingCard({trip}:{trip:CustomerTrip}) {
  const theme=useTheme(),tracking=trip.tracking;
  const [now,setNow]=useState(()=>Date.now());
  const [mapStatus,setMapStatus]=useState<MapStatus>('loading');
  const [follow,setFollow]=useState(true);
  const rawMapAvailable=useRawDriverMapAvailable();
  const stopFollowing=useCallback(()=>setFollow(false),[]);
  useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(id);},[]);
  const summary=tracking&&isTrackingStage(trip.status)?trackingPresentation(trip.status,tracking,now):null;
  const targetPoint=trip.status==='in-progress'?tracking?.destination:tracking?.pickup;
  const targetLat=targetPoint?.latitude,targetLng=targetPoint?.longitude;
  const driverLat=tracking?.driverPosition?.latitude,driverLng=tracking?.driverPosition?.longitude;
  const target=useMemo(()=>targetLat===undefined||targetLng===undefined?undefined:{latitude:targetLat,longitude:targetLng},[targetLat,targetLng]);
  const driverCoordinates=useMemo(()=>driverLat===undefined||driverLng===undefined?undefined:{latitude:driverLat,longitude:driverLng},[driverLat,driverLng]);
  const driver=summary?.position?driverCoordinates:undefined;
  if(!isTrackingStage(trip.status))return null;
  const travelling=trip.status==='in-progress';
  const signal=summary?.signal??'unavailable';
  const age=summary?.ageSeconds;
  const gpsLabel=signal==='fresh'?(age!==null&&age!==undefined&&age>4?`GPS cập nhật ${age} giây trước`:'GPS vừa cập nhật'):
    signal==='expired'?'Vị trí cũ đã hết hạn':'Đang chờ vị trí tài xế';
  const distance=summary?.distance;
  return <View nativeID="ymo-trip-tracking" style={[styles.card,{borderColor:theme.border,backgroundColor:theme.surface}]}>
    <View style={styles.summary}>
      <View style={{flex:1,gap:5}}>
        <ThemedText style={styles.heading}>Theo dõi tài xế</ThemedText>
        {distance!==null&&distance!==undefined?<ThemedText style={[styles.distance,{color:theme.primary}]}>{distance<1000?`${Math.round(distance)} m`:`${(distance/1000).toFixed(1)} km`}</ThemedText>:<ThemedText style={styles.distance}>—</ThemedText>}
        <ThemedText type="small" themeColor="textSecondary">Cách {travelling?'điểm đến':'điểm đón'} · đường thẳng</ThemedText>
      </View>
      <View style={[styles.signal,{borderColor:theme.border}]}>
        <View style={[styles.dot,{backgroundColor:signal==='fresh'?'#16805D':'#C47D0A'}]}/>
        <ThemedText type="small" themeColor="textSecondary" style={{flexShrink:1}} accessibilityLiveRegion="polite">{gpsLabel}</ThemedText>
      </View>
    </View>
    {MapSupportsPointSelection&&target&&<View style={[styles.map,{backgroundColor:theme.background}]}>
      <MapCanvas point={null} pickupPoint={travelling?undefined:target} destinationPoint={travelling?target:undefined}
        driverPoint={driver} serverRoute trackingFollow={follow} onTrackingInteraction={stopFollowing}
        onSelect={ignoreSelection} onStatus={setMapStatus}/>
      {mapStatus==='loading'&&<View style={[styles.notice,{backgroundColor:theme.surface}]}><ThemedText type="small">Đang tải bản đồ...</ThemedText></View>}
      {mapStatus==='error'?<View style={[StyleSheet.absoluteFill,styles.mapFailure,{backgroundColor:theme.surface}]}>
        <AppIcon name="map" size={32} color={theme.primary}/>
        <ThemedText style={{fontWeight:'700',textAlign:'center'}}>Bản đồ trực tiếp chưa khả dụng</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={{textAlign:'center'}}>Trạng thái chuyến vẫn tiếp tục được cập nhật.</ThemedText>
      </View>:!follow&&<Pressable accessibilityRole="button" accessibilityLabel="Theo dõi lại tài xế" onPress={()=>setFollow(true)}
        style={[styles.recenter,{backgroundColor:theme.surface,borderColor:theme.border}]}>
        <AppIcon name="target" color={follow?theme.primary:theme.textSecondary}/>
        <ThemedText type="small">Theo dõi lại</ThemedText>
      </Pressable>}
    </View>}
    {MapSupportsPointSelection&&target&&mapStatus==='ready'&&<View style={styles.legend}>
      <View style={styles.legendItem}><View style={[styles.dot,{backgroundColor:'#16805D'}]}/><ThemedText type="small" themeColor="textSecondary">Tài xế</ThemedText></View>
      <View style={styles.legendItem}><View style={[styles.dot,{backgroundColor:travelling?'#FF9400':'#0077F5'}]}/><ThemedText type="small" themeColor="textSecondary">{travelling?'Điểm đến':'Điểm đón'}</ThemedText></View>
    </View>}
    {!MapSupportsPointSelection&&rawMapAvailable&&<RawDriverMap driver={driver}/>}
    {!MapSupportsPointSelection&&!rawMapAvailable&&<View style={[styles.fallback,{backgroundColor:theme.background}]}>
      <AppIcon name="map" size={26} color={theme.primary}/>
      <ThemedText themeColor="textSecondary" type="small" style={{flex:1}}>Bản đồ Google nhúng chưa hỗ trợ marker tài xế trực tiếp. Trạng thái và GPS vẫn tự cập nhật.</ThemedText>
    </View>}
    {signal!=='fresh'&&<ThemedText type="small" themeColor="textSecondary">Không hiển thị vị trí đã cũ hoặc chưa được xác thực.</ThemedText>}
    <ThemedText type="small" themeColor="textSecondary">Khoảng cách đường thẳng chưa phải quãng đường hoặc thời gian đến dự kiến.</ThemedText>
  </View>;
}
const styles=StyleSheet.create({
  card:{borderWidth:1,borderRadius:18,padding:14,gap:12},
  summary:{flexDirection:'row',alignItems:'flex-start',justifyContent:'space-between',gap:12,flexWrap:'wrap'},
  heading:{fontSize:15,fontWeight:'700'},distance:{fontSize:30,lineHeight:36,fontWeight:'700'},
  signal:{flexDirection:'row',alignItems:'center',gap:6,borderWidth:1,borderRadius:18,paddingHorizontal:9,paddingVertical:6,maxWidth:168},
  dot:{width:9,height:9,borderRadius:5},map:{height:300,overflow:'hidden',borderRadius:14},
  mapFailure:{alignItems:'center',justifyContent:'center',padding:20,gap:10},
  notice:{position:'absolute',top:12,left:12,paddingHorizontal:10,paddingVertical:8,borderRadius:10},
  recenter:{position:'absolute',top:12,right:12,minHeight:44,minWidth:44,paddingHorizontal:10,borderWidth:1,borderRadius:12,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6},
  legend:{flexDirection:'row',alignItems:'center',gap:16,flexWrap:'wrap'},legendItem:{flexDirection:'row',alignItems:'center',gap:6},
  fallback:{flexDirection:'row',alignItems:'center',padding:12,borderRadius:12,gap:10},
});
