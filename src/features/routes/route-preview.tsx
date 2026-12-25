import { Pressable, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatRouteDistance, formatRouteDuration, type RouteMode } from './route-model';
import { routeFailureMessage, type RouteState } from './route-state';

export function RoutePreview({state, mode, retry}: {state:RouteState; mode?:RouteMode; retry:()=>void}) {
  const theme=useTheme();
  if (state.kind==='idle') return null;
  const label=state.kind==='loading' ? 'Đang tính tuyến đường…' : routeFailureMessage(state);
  return <View nativeID="ymo-route-preview" style={{borderWidth:1,borderColor:theme.border,borderRadius:16,padding:12,marginHorizontal:4,marginBottom:12,gap:4}}>
    {state.kind==='ready' ? <>
      <ThemedText type="small" themeColor="textSecondary">Tuyến đường dự kiến · {mode==='TWO_WHEELER' ? 'Xe máy' : 'Ô tô'}</ThemedText>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
        <ThemedText testID="route-distance" style={{fontSize:20,fontWeight:'700'}}>{formatRouteDistance(state.route.distanceMeters)}</ThemedText>
        <ThemedText testID="route-duration" style={{fontSize:20,fontWeight:'700'}}>{formatRouteDuration(state.route.durationSeconds)}</ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary">Google Maps · Chưa tính giao thông trực tiếp</ThemedText>
    </> : <ThemedText accessibilityLiveRegion="polite" type="small">{label}</ThemedText>}
    {state.kind!=='ready' && state.kind!=='loading' && state.kind!=='unconfirmed' && <Pressable accessibilityRole="button" onPress={retry} style={{minHeight:44,justifyContent:'center',alignSelf:'flex-start'}}>
      <ThemedText type="linkPrimary">Thử lại tuyến đường</ThemedText>
    </Pressable>}
  </View>;
}
