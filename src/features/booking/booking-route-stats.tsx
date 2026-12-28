import {Pressable, StyleSheet, View} from 'react-native';
import {AppIcon} from '@/components/brand/app-icon';
import {ThemedText} from '@/components/themed-text';
import {formatRouteDistance, formatRouteDuration} from '@/features/routes/route-model';
import {routeFailureMessage, type RouteState} from '@/features/routes/route-state';

export function BookingRouteStats({state, retry}: {state: RouteState; retry: () => void}) {
  if (state.kind === 'idle') return null;
  if (state.kind !== 'ready') return <View nativeID="ymo-booking-route-stats" style={styles.status}>
    <ThemedText type="small" accessibilityLiveRegion="polite">{state.kind === 'loading' ? 'Đang tính tuyến đường…' : routeFailureMessage(state)}</ThemedText>
    {state.kind !== 'loading' && <Pressable accessibilityRole="button" onPress={retry} style={styles.retry}>
      <ThemedText type="linkPrimary">Thử lại tuyến đường</ThemedText>
    </Pressable>}
  </View>;
  return <View nativeID="ymo-booking-route-stats" testID="booking-route-metrics" style={styles.stats}>
    <View style={styles.metric}>
      <AppIcon name="road" size={21} color="#33547D" />
      <View style={styles.copy}><ThemedText style={styles.label}>Quãng đường</ThemedText>
        <ThemedText testID="route-distance" style={styles.value}>{formatRouteDistance(state.route.distanceMeters)}</ThemedText></View>
    </View>
    <View style={[styles.metric, styles.divider]}>
      <AppIcon name="clock" size={21} color="#33547D" />
      <View style={styles.copy}><ThemedText style={styles.label}>Thời gian dự kiến</ThemedText>
        <ThemedText testID="route-duration" style={styles.value}>{formatRouteDuration(state.route.durationSeconds)}</ThemedText></View>
    </View>
  </View>;
}
const styles = StyleSheet.create({
  stats: {flexDirection: 'row', backgroundColor: '#EFF5FF', borderRadius: 14, paddingVertical: 12, marginTop: 40},
  metric: {flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, gap: 8, minWidth: 0},
  divider: {borderLeftWidth: 1, borderLeftColor: '#D5E2F5'}, copy: {flexShrink: 1, gap: 3},
  label: {fontSize: 10, lineHeight: 15, color: '#456080'}, value: {fontSize: 16, lineHeight: 22, fontWeight: '700'},
  status: {padding: 12, borderRadius: 14, backgroundColor: '#EFF5FF', marginTop: 40, gap: 4},
  retry: {minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start'},
});
