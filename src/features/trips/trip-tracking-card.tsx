import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { MapCanvas, MapSupportsPointSelection } from '../maps/map-canvas';
import type { MapStatus } from '../maps/map-model';
import type { CustomerTrip } from './trip-client';
import { directDistanceMeters, freshDriverPosition } from './trip-tracking';

const ignoreSelection=()=>{};
export function TripTrackingCard({trip}:{trip:CustomerTrip}) {
  const theme=useTheme(),tracking=trip.tracking;
  const [now,setNow]=useState(()=>Date.now());
  const [mapStatus,setMapStatus]=useState<MapStatus>('loading');
  useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(id);},[]);
  const position=tracking?freshDriverPosition(tracking,now):null;
  const pickupLat=tracking?.pickup.latitude,pickupLng=tracking?.pickup.longitude;
  const destLat=tracking?.destination.latitude,destLng=tracking?.destination.longitude;
  const driverLat=position?.latitude,driverLng=position?.longitude;
  const pickup=useMemo(()=>pickupLat===undefined||pickupLng===undefined?undefined:{latitude:pickupLat,longitude:pickupLng},[pickupLat,pickupLng]);
  const destination=useMemo(()=>destLat===undefined||destLng===undefined?undefined:{latitude:destLat,longitude:destLng},[destLat,destLng]);
  const driverPoint=useMemo(()=>driverLat===undefined||driverLng===undefined?undefined:{latitude:driverLat,longitude:driverLng},[driverLat,driverLng]);
  if(!tracking||!pickup||!destination)return null;
  const travelling=trip.status==='in-progress';
  const target=travelling?destination:pickup;
  const distance=driverPoint?directDistanceMeters({latitude:driverPoint.latitude,longitude:driverPoint.longitude},target):null;
  return <View nativeID="ymo-trip-tracking" style={[styles.card,{borderColor:theme.border}]}>
    <ThemedText style={{fontWeight:'700'}}>Theo dõi tài xế</ThemedText>
    <ThemedText accessibilityLiveRegion="polite" themeColor="textSecondary">
      {driverPoint?'Đã cập nhật vị trí tài xế.':'Chưa nhận được vị trí mới của tài xế.'}
    </ThemedText>
    {distance!==null&&<ThemedText style={{fontWeight:'700'}}>
      Cách {travelling?'điểm đến':'điểm đón'} {distance<1000?`${Math.round(distance)} m`:`${(distance/1000).toFixed(1)} km`} (đường thẳng)
    </ThemedText>}
    {MapSupportsPointSelection&&<View style={[styles.map,{backgroundColor:theme.background}]}>
      <MapCanvas point={null} pickupPoint={pickup} destinationPoint={destination} driverPoint={driverPoint}
        serverRoute onSelect={ignoreSelection} onStatus={setMapStatus}/>
      {mapStatus==='error'&&<View style={[StyleSheet.absoluteFill,styles.mapFailure,{backgroundColor:theme.surface}]}>
        <ThemedText>Chưa tải được bản đồ trực tiếp.</ThemedText>
      </View>}
    </View>}
    {!MapSupportsPointSelection&&<ThemedText type="small" themeColor="textSecondary">Bản đồ nhúng chưa hỗ trợ đánh dấu vị trí tài xế trực tiếp.</ThemedText>}
    <ThemedText type="small" themeColor="textSecondary">Khoảng cách đường thẳng chỉ tham khảo; chưa phải thời gian đến dự kiến.</ThemedText>
  </View>;
}
const styles=StyleSheet.create({card:{borderWidth:1,borderRadius:12,padding:12,gap:8},map:{height:220,overflow:'hidden',borderRadius:12},mapFailure:{alignItems:'center',justifyContent:'center',padding:12}});
