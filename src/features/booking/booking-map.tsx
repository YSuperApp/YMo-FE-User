import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppIcon } from '@/components/brand/app-icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

export function BookingMap({ compact }: { compact: boolean }) {
  const theme = useTheme();
  const [zoom, setZoom] = useState(1);
  return <View nativeID="ymo-booking-map" style={[styles.map, compact ? { aspectRatio: 2.1 } : { height: 410 }]}>
    <Image source={require('@/assets/booking/route-illustration.jpg')} contentFit="fill"
      accessibilityLabel="Lộ trình minh họa, không phải bản đồ chỉ đường thực tế"
      style={[StyleSheet.absoluteFill, { transform: [{ scale: zoom }] }]} />
    <View style={[styles.zoom, { backgroundColor: theme.surface }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Phóng to bản đồ minh họa" disabled={zoom >= 2}
        aria-disabled={zoom >= 2} onPress={() => setZoom(value => Math.min(2, value + 0.25))} style={styles.zoomButton}>
        <AppIcon name="plus" color={zoom >= 2 ? theme.onDisabled : theme.text} />
      </Pressable>
      <View style={{ height: 1, backgroundColor: theme.border }} />
      <Pressable accessibilityRole="button" accessibilityLabel="Thu nhỏ bản đồ minh họa" disabled={zoom <= 1}
        aria-disabled={zoom <= 1} onPress={() => setZoom(value => Math.max(1, value - 0.25))} style={styles.zoomButton}>
        <AppIcon name="minus" color={zoom <= 1 ? theme.onDisabled : theme.text} />
      </Pressable>
    </View>
    <View style={styles.caption}><ThemedText style={styles.captionText}>Lộ trình minh họa</ThemedText></View>
    <Pressable accessibilityRole="button" accessibilityLabel="Định vị lại bản đồ minh họa" onPress={() => setZoom(1)}
      style={[styles.recenter, { backgroundColor: theme.surface }]}>
      <AppIcon name="history" size={20} /><ThemedText type="smallBold">Định vị lại</ThemedText>
    </Pressable>
  </View>;
}
const styles = StyleSheet.create({
  map: { overflow: 'hidden', borderRadius: 24, backgroundColor: '#E9EDF1' },
  zoom: { position: 'absolute', top: 18, right: 16, borderRadius: 20, padding: 2, boxShadow: '0 2px 8px #14244125' },
  zoomButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  recenter: { position: 'absolute', bottom: 30, right: 16, paddingHorizontal: 16, minHeight: 44, borderRadius: 24,
    flexDirection: 'row', alignItems: 'center', gap: 6, boxShadow: '0 3px 10px #14244125' },
  caption: { position: 'absolute', bottom: 32, left: 12, backgroundColor: '#FFFFFFE8', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  captionText: { color: '#52627A', fontSize: 10, lineHeight: 18 },
});
