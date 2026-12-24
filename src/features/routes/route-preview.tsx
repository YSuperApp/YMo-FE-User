import { Pressable, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatRouteDistance, formatRouteDuration, type RouteMode } from './route-model';
import type { RouteState } from './use-journey-route';

export function RoutePreview({state, mode, retry, embed}: {state:RouteState; mode?:RouteMode; retry:()=>void; embed:boolean}) {
  const theme=useTheme();
  if (state.kind==='idle') return null;
  const label=state.kind==='loading' ? 'Đang tính tuyến đường…' : state.kind==='no-route' ? 'Chưa tìm thấy tuyến đường phù hợp. Bạn có thể sửa địa chỉ.' :
    state.kind==='limited' ? 'Dịch vụ tuyến đường đang tạm giới hạn.' : 'Chưa tính được khoảng cách và thời gian di chuyển.';
  return <View nativeID="ymo-route-preview" style={{borderWidth:1,borderColor:theme.border,borderRadius:16,padding:12,marginHorizontal:4,marginBottom:12,gap:4}}>
    {state.kind==='ready' ? <>
      <ThemedText type="small" themeColor="textSecondary">Tuyến đường dự kiến · {mode==='TWO_WHEELER' ? 'Xe máy' : 'Ô tô'}</ThemedText>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
        <ThemedText testID="route-distance" style={{fontSize:20,fontWeight:'700'}}>{formatRouteDistance(state.route.distanceMeters)}</ThemedText>
        <ThemedText testID="route-duration" style={{fontSize:20,fontWeight:'700'}}>{formatRouteDuration(state.route.durationSeconds)}</ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary">Google Maps · Chưa tính giao thông trực tiếp</ThemedText>
    </> : <ThemedText accessibilityLiveRegion="polite" type="small">{label}</ThemedText>}
    {state.kind!=='ready' && state.kind!=='loading' && <Pressable accessibilityRole="button" onPress={retry} style={{minHeight:44,justifyContent:'center',alignSelf:'flex-start'}}>
      <ThemedText type="linkPrimary">Thử lại tuyến đường</ThemedText>
    </Pressable>}
    {embed && mode==='TWO_WHEELER' && <ThemedText type="small" themeColor="textSecondary">Bản đồ nhúng xem trước đường ô tô; tuyến xe máy có thể khác.</ThemedText>}
  </View>;
}
