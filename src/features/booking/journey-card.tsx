import { Pressable, StyleSheet, View } from 'react-native';
import { AppIcon } from '@/components/brand/app-icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { JourneyDraft } from './booking-model';

export function JourneyCard({ journey, onEdit, compact }: { journey: JourneyDraft; onEdit: () => void; compact: boolean }) {
  const theme = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel="Chỉnh sửa điểm đón và điểm đến" onPress={onEdit}
    style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, padding: compact ? 12 : 24, gap: compact ? 10 : 14 }]}>
    <View style={styles.timeline} accessible={false}>
      <View style={styles.origin} /><View style={[styles.line, { backgroundColor: theme.border }]} /><AppIcon name="pin" color="#FF9400" size={30} />
    </View>
    <View style={[styles.addresses, compact && { gap: 10 }]}>
      <View style={styles.address}>
        <ThemedText type="small" themeColor="textSecondary" style={compact && styles.compactLabel}>Điểm đón</ThemedText>
        <ThemedText style={[styles.name, { fontSize: compact ? 16 : 20, lineHeight: compact ? 22 : 26 }]}>{journey.pickup}</ThemedText>
        {!!journey.pickupDetail && <ThemedText type="small" style={compact && styles.compactLabel}>({journey.pickupDetail})</ThemedText>}
      </View>
      <View style={styles.address}>
        <ThemedText type="small" themeColor="textSecondary" style={compact && styles.compactLabel}>Điểm đến</ThemedText>
        <ThemedText style={[styles.name, { fontSize: compact ? 16 : 20, lineHeight: compact ? 22 : 26 }]}>{journey.destination}</ThemedText>
        {!!journey.destinationDetail && <ThemedText type="small" style={compact && styles.compactLabel}>({journey.destinationDetail})</ThemedText>}
      </View>
    </View>
    <AppIcon name="chevron" size={24} />
  </Pressable>;
}
const styles = StyleSheet.create({
  card: { borderRadius: 24, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 14, boxShadow: '0 4px 12px #1424410D' },
  addresses: { flex: 1, minWidth: 0, gap: 18 }, address: { gap: 1 }, name: { fontWeight: '700', lineHeight: 26 },
  compactLabel: { fontSize: 12, lineHeight: 17 },
  timeline: { width: 30, alignSelf: 'stretch', alignItems: 'center', paddingTop: 8, paddingBottom: 12 },
  origin: { width: 22, height: 22, borderRadius: 12, backgroundColor: '#0070FF' }, line: { width: 2, flex: 1, marginVertical: 7 },
});
