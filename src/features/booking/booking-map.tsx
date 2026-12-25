import { useMemo, useState } from 'react';
import { useBooking } from './booking-provider';
import { journeyMapPoints, journeyMapRoute } from './booking-model';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppIcon } from '@/components/brand/app-icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { MapCanvas, MapSupportsPointSelection } from '@/features/maps/map-canvas';
import type { MapPoint, MapStatus } from '@/features/maps/map-model';
import { useMapLocation } from '@/features/maps/use-map-location';
import type { RouteState } from '@/features/routes/use-journey-route';
import type { RouteMode } from '@/features/routes/route-model';
import { RoutePreview } from '@/features/routes/route-preview';

export function BookingMap({ compact, guidance, retry, mode }: { compact:boolean; guidance:RouteState; retry:()=>void; mode?:RouteMode }) {
  const theme = useTheme();
  const { draft } = useBooking();
  const stops = journeyMapPoints(draft);
  const route = useMemo(() => journeyMapRoute(draft), [draft]);
  const [presentation, setPresentation] = useState<'sdk'|'embed'>(MapSupportsPointSelection ? 'sdk' : 'embed');
  const [point, setPoint] = useState<MapPoint | null>(null);
  const [status, setStatus] = useState<MapStatus>('loading');
  const { locating, message, locate } = useMapLocation(setPoint);
  const statusMessage = status === 'loading' ? 'Đang tải bản đồ…' : '';
  const hint = [statusMessage, presentation === 'sdk' ? message || (point ? 'Điểm trên bản đồ chưa phải điểm đón.' : '') : ''].filter(Boolean).join(' ');
  const path = guidance.kind === 'ready' && guidance.route.travelMode === mode ? guidance.route.path : undefined;
  return <><View nativeID="ymo-booking-map" style={[styles.map,
    compact ? { aspectRatio: 2.1, minHeight: 220, marginBottom: 12 } : { height: 410 }, { backgroundColor: theme.background }]}>
    <View style={StyleSheet.absoluteFill}><MapCanvas {...stops} route={route} serverRoute path={path} point={point} onSelect={setPoint} onStatus={setStatus} onPresentationChange={setPresentation} /></View>
    {presentation === 'sdk' && status === 'ready' && <Pressable accessibilityRole="button" accessibilityLabel="Hiển thị vị trí của tôi" disabled={locating}
      accessibilityState={{ disabled: locating, busy: locating }} onPress={() => { void locate(); }}
      style={[styles.locate, { backgroundColor: theme.surface, opacity: locating ? 0.6 : 1 }]}>
      <AppIcon name="history" size={20} /><ThemedText type="smallBold">{locating ? 'Đang định vị…' : 'Vị trí của tôi'}</ThemedText>
    </Pressable>}
    {status === 'error' && <View style={[StyleSheet.absoluteFill, styles.unavailable, {backgroundColor:theme.surface}]}>
      <AppIcon name="pin" size={32} color={theme.textSecondary} />
      <ThemedText accessibilityLiveRegion="polite" type="smallBold">Chưa tải được bản đồ Google Maps.</ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={{textAlign:'center'}}>Bạn vẫn có thể xem địa chỉ, quãng đường và báo giá khi hệ thống cung cấp.</ThemedText>
    </View>}
    {status !== 'error' && !!hint && <View pointerEvents="none" style={[styles.message, { backgroundColor: theme.surface }]}>
      <ThemedText type="small" accessibilityLiveRegion="polite">{hint}</ThemedText>
    </View>}
  </View>
    {presentation === 'embed' && !!route && <ThemedText type="small" themeColor="textSecondary" style={{marginHorizontal:12,marginVertical:8}}>Bản đồ nhúng chỉ xem trước đường ô tô; tuyến đường và báo giá xe máy được tính riêng.{(stops.pickupPoint?.source==='gps' || stops.destinationPoint?.source==='gps') ? ' Google có thể hiển thị tên địa điểm gần tọa độ GPS.' : ''}</ThemedText>}
    <RoutePreview state={guidance} mode={mode} retry={retry} />
  </>;
}
const styles = StyleSheet.create({
  map: { overflow: 'hidden', borderRadius: 24 },
  locate: { position: 'absolute', top: 12, right: 12, paddingHorizontal: 12, minHeight: 44,
    borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 6, boxShadow: '0 2px 8px #14244125' },
  unavailable: {alignItems:'center',justifyContent:'center',gap:8,padding:24},
  message: { position: 'absolute', top: 64, left: 12, right: 12, borderRadius: 8, padding: 10 },
});
