import { useMemo, useState } from 'react';
import { useBooking } from './booking-provider';
import { journeyMapPoints, journeyMapRoute } from './booking-model';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { AppIcon } from '@/components/brand/app-icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { MapCanvas, MapSupportsPointSelection } from '@/features/maps/map-canvas';
import type { MapPoint, MapStatus, MapRouteStatus } from '@/features/maps/map-model';
import { useMapLocation } from '@/features/maps/use-map-location';
import { useJourneyRoute } from '@/features/routes/use-journey-route';
import { RoutePreview } from '@/features/routes/route-preview';
import { useIsFocused } from 'expo-router';

export function BookingMap({ compact }: { compact: boolean }) {
  const theme = useTheme();
  const { draft } = useBooking();
  const focused = useIsFocused();
  const {state: guidance, retry, mode} = useJourneyRoute(draft, focused);
  const stops = journeyMapPoints(draft);
  const route = useMemo(() => journeyMapRoute(draft), [draft]);
  const [routeStatus, setRouteStatus] = useState<MapRouteStatus>('ready');
  const [point, setPoint] = useState<MapPoint | null>(null);
  const [status, setStatus] = useState<MapStatus>('loading');
  const { locating, message, locate } = useMapLocation(setPoint);
  const statusMessage = status === 'loading' ? 'Đang tải bản đồ…'
    : status === 'error' ? 'Chưa tải được bản đồ. Bạn vẫn có thể nhập địa chỉ.' : '';
  const routeMessage = !route || MapSupportsPointSelection ? '' : routeStatus === 'loading' ? 'Đang tải đường đi…'
    : routeStatus === 'unconfigured' ? 'Chưa cấu hình bản đồ chỉ đường.'
    : routeStatus === 'error' ? 'Chưa tải được đường đi. Vui lòng kiểm tra lại địa chỉ hoặc thử lại sau.' : '';
  const hint = [routeMessage || statusMessage, message || (point ? 'Điểm trên bản đồ chưa phải điểm đón.' : '')].filter(Boolean).join(' ');
  return <><View nativeID="ymo-booking-map" style={[styles.map,
    compact ? { aspectRatio: 2.1, minHeight: 220, marginBottom: 12 } : { height: 410 }, { backgroundColor: theme.background }]}>
    <View style={StyleSheet.absoluteFill}><MapCanvas {...stops} route={route} serverRoute path={guidance.kind === 'ready' ? guidance.route.path : undefined} onRouteStatus={setRouteStatus} point={point} onSelect={setPoint} onStatus={setStatus} /></View>
    {MapSupportsPointSelection && <Pressable accessibilityRole="button" accessibilityLabel="Hiển thị vị trí của tôi" disabled={locating}
      accessibilityState={{ disabled: locating, busy: locating }} onPress={() => { void locate(); }}
      style={[styles.locate, { backgroundColor: theme.surface, opacity: locating ? 0.6 : 1 }]}>
      <AppIcon name="history" size={20} /><ThemedText type="smallBold">{locating ? 'Đang định vị…' : 'Vị trí của tôi'}</ThemedText>
    </Pressable>}
    {!!hint && <View pointerEvents="none" style={[styles.message, { backgroundColor: theme.surface }]}>
      <ThemedText type="small" accessibilityLiveRegion="polite">{hint}</ThemedText>
    </View>}
  </View>
    <RoutePreview state={guidance} mode={mode} retry={retry} embed={Platform.OS === 'web' && !MapSupportsPointSelection} />
    {(stops.pickupPoint || stops.destinationPoint) && <View nativeID="ymo-selected-stops" style={{ gap: 4, padding: 12 }}>
      {stops.pickupPoint && <ThemedText type="small" style={{ color: theme.text }}>Điểm đón đã chọn: {draft?.pickup}</ThemedText>}
      {stops.destinationPoint && <ThemedText type="small" style={{ color: theme.text }}>Điểm đến đã chọn: {draft?.destination}</ThemedText>}
      {!MapSupportsPointSelection && !route && <ThemedText type="small" themeColor="textSecondary">Chưa thể hiển thị các điểm đã chọn trên bản đồ này.</ThemedText>}
    </View>}
  </>;
}
const styles = StyleSheet.create({
  map: { overflow: 'hidden', borderRadius: 24 },
  locate: { position: 'absolute', top: 12, right: 12, paddingHorizontal: 12, minHeight: 44,
    borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 6, boxShadow: '0 2px 8px #14244125' },
  message: { position: 'absolute', top: 64, left: 12, right: 12, borderRadius: 8, padding: 10 },
});
