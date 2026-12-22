import { SessionPanel } from '@/features/session/session-panel';
import { Link } from 'expo-router';
import { AppRoutes } from '@/navigation/routes';
import { Pressable, StyleSheet, View } from 'react-native';
import { Radius, Spacing, TypeSize } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLayoutMode } from '@/hooks/use-layout-mode';
import { ThemedText } from '@/components/themed-text';
import { AppIcon } from '@/components/brand/app-icon';
import { FeedbackState } from '@/components/brand/feedback-state';
import { PageShell } from '@/components/brand/page-shell';
import { ActionButton } from '@/components/brand/action-button';

export function HomeScreen() {
  const theme = useTheme();
  const { wide, compact } = useLayoutMode();
  return <PageShell>
    <View style={styles.intro}>
      <ThemedText nativeID="ymo-page-heading" accessibilityRole="header" aria-level={1} style={[styles.heading, { fontSize: compact ? TypeSize.headline : TypeSize.display }]}>Đi đâu hôm nay?</ThemedText>
      <ThemedText themeColor="textSecondary">Chọn cách di chuyển phù hợp cho hành trình của bạn.</ThemedText>
    </View>
    <View nativeID="ymo-home-workspace" style={[styles.workspace, wide && styles.workspaceWide]}>
      <View nativeID="ymo-home-booking" style={[styles.panel, wide && styles.bookingWide, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.panelHeading}><AppIcon name="location" color={theme.primary} /><ThemedText style={styles.panelTitle}>Hành trình của bạn</ThemedText></View>
        <Pressable disabled accessibilityRole="button" accessibilityLabel="Bạn muốn đi đâu? Dịch vụ chưa khả dụng" accessibilityState={{ disabled: true }}
          style={[styles.destination, { borderColor: theme.border, backgroundColor: theme.background }]}>
          <AppIcon name="map" color={theme.textSecondary} /><ThemedText themeColor="textSecondary" style={styles.destinationText}>Bạn muốn đi đâu?</ThemedText>
        </Pressable>
        <View style={[styles.notice, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small" themeColor="textSecondary">Dịch vụ đặt xe hiện chưa khả dụng.</ThemedText>
        </View>
        <View style={[styles.services, { borderTopColor: theme.border }]}>
          <ThemedText type="smallBold">Lựa chọn di chuyển</ThemedText>
          <View style={styles.serviceRow}>
            {([{ icon: 'bike', name: 'Xe máy' }, { icon: 'car', name: 'Ô tô 4 chỗ' }, { icon: 'car', name: 'Ô tô 7 chỗ' }] as const).map(item =>
              <View key={item.name} style={[styles.service, { backgroundColor: theme.background }]}>
                <AppIcon name={item.icon} color={theme.primary} size={26} /><ThemedText type="small" style={styles.serviceName}>{item.name}</ThemedText>
              </View>)}
          </View>
        </View>
        <Link href={AppRoutes.services.href} asChild><ActionButton label="Xem dịch vụ" icon="arrow" variant="secondary" accessibilityRole="link" /></Link>
        <SessionPanel />
      </View>
      <View style={[styles.map, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
        <View style={styles.mapHeading}><AppIcon name="map" color={theme.textSecondary} size={18} /><ThemedText type="small" themeColor="textSecondary">Không gian hành trình</ThemedText></View>
        <View style={styles.mapEmpty}><FeedbackState kind="empty" title="Bản đồ chưa khả dụng" description="Điểm đón và lộ trình sẽ hiển thị tại đây khi dịch vụ sẵn sàng." /></View>
      </View>
    </View>
    <ThemedText type="small" themeColor="textSecondary">YMo · Di chuyển cùng bạn</ThemedText>
  </PageShell>;
}
const styles = StyleSheet.create({
  intro: { gap: Spacing.compact }, heading: { fontWeight: '700', lineHeight: 54, letterSpacing: -1.4 },
  workspace: { gap: Spacing.four }, workspaceWide: { flexDirection: 'row', alignItems: 'stretch' },
  panel: { borderWidth: 1, borderRadius: Radius.panel, padding: Spacing.four, gap: Spacing.four }, bookingWide: { width: 368 },
  panelHeading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two }, panelTitle: { fontSize: 20, fontWeight: '700' },
  destination: { minHeight: 64, borderWidth: 1, borderRadius: Radius.control, paddingHorizontal: Spacing.three,
    flexDirection: 'row', alignItems: 'center', gap: Spacing.compact }, destinationText: { flexShrink: 1 },
  notice: { borderRadius: Radius.control, padding: Spacing.compact },
  services: { borderTopWidth: 1, paddingTop: Spacing.four, gap: Spacing.three }, serviceRow: { flexDirection: 'row', gap: Spacing.two },
  service: { flex: 1, minHeight: 92, borderRadius: Radius.control, alignItems: 'center', justifyContent: 'center', padding: Spacing.two, gap: Spacing.two },
  serviceName: { fontSize: 12, textAlign: 'center', fontWeight: '600' },
  link: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.two, alignSelf: 'flex-start' },
  map: { flex: 1, minHeight: 336, borderRadius: Radius.panel, borderWidth: 1, padding: Spacing.four },
  mapHeading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two }, mapEmpty: { flex: 1, justifyContent: 'center' },
});
