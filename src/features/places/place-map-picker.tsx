import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { DetailModal } from '@/components/brand/detail-modal';
import { ThemedText } from '@/components/themed-text';
import { MapCanvas } from '@/features/maps/map-canvas';
import type { MapPoint, MapStatus } from '@/features/maps/map-model';
import { useTheme } from '@/hooks/use-theme';
export function PlaceMapPicker({ title, initialPoint, onClose, onPick }: { title: string; initialPoint?: MapPoint; onClose: () => void; onPick: (point: MapPoint) => void }) {
  const theme = useTheme(); const [point, setPoint] = useState<MapPoint | null>(initialPoint ?? null); const [status, setStatus] = useState<MapStatus>('loading');
  return <DetailModal visible title={title} onClose={onClose}>
    <ThemedText type="small">Chạm vào bản đồ để chọn vị trí, rồi xác nhận.</ThemedText>
    <View style={{ height: 300, overflow: 'hidden', borderRadius: 12 }}><MapCanvas selectionMode point={point} onSelect={setPoint} onStatus={setStatus} /></View>
    {status !== 'ready' && <ThemedText accessibilityLiveRegion="polite">{status === 'error' ? 'Chưa tải được bản đồ. Bạn có thể quay lại nhập địa chỉ.' : 'Đang tải bản đồ…'}</ThemedText>}
    {point && status === 'ready' && <ThemedText type="small" accessibilityLiveRegion="polite">Vị trí đã chọn: {point.latitude.toFixed(5)}, {point.longitude.toFixed(5)}</ThemedText>}
    <Pressable accessibilityRole="button" accessibilityLabel="Xác nhận vị trí trên bản đồ" disabled={!point || status !== 'ready'}
      accessibilityState={{ disabled: !point || status !== 'ready' }} onPress={() => { if (point && status === 'ready') onPick(point); }}
      style={{ minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 12, backgroundColor: theme.primary, opacity: point && status === 'ready' ? 1 : 0.5 }}>
      <ThemedText style={{ color: theme.onPrimary }}>Xác nhận vị trí</ThemedText>
    </Pressable>
  </DetailModal>;
}
