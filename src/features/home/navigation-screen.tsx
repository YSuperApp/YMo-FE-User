import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { PageShell } from '@/components/brand/page-shell';
import { AppIcon, type AppIconName } from '@/components/brand/app-icon';
import { ThemedText } from '@/components/themed-text';
import { SessionPanel } from '@/features/session/session-panel';
import { AppRoutes } from '@/navigation/routes';
import { useTheme } from '@/hooks/use-theme';

const content = {
  history: { title: 'Lịch sử chuyến', icon: 'history', heading: 'Hành trình của bạn bắt đầu từ đây', detail: 'Bạn có thể kiểm tra yêu cầu đặt xe đang chờ. Lịch sử đầy đủ sẽ được bổ sung ở giai đoạn sau.' },
  schedule: { title: 'Đặt lịch trước', icon: 'calendar', heading: 'Chủ động cho mọi hành trình', detail: 'Đặt lịch trước chưa khả dụng. Bạn vẫn có thể bắt đầu hành trình đặt xe ngay trên trang chủ.' },
  wallet: { title: 'Ví & Thanh toán', icon: 'wallet', heading: 'Ví YMo', detail: 'Ví YMo và thanh toán điện tử chưa khả dụng. Trong môi trường DEV, YMo chỉ hỗ trợ ghi nhận thanh toán tiền mặt.' },
  account: { title: 'Tài khoản', icon: 'person', heading: 'Chào mừng bạn đến với YMo', detail: 'Quản lý tài khoản và phiên đăng nhập của bạn.' },
} satisfies Record<string, { title: string; icon: AppIconName; heading: string; detail: string }>;
export function NavigationScreen({ section }: { section: keyof typeof content }) {
  const theme = useTheme();
  const item = content[section];
  return <PageShell>
    <ThemedText nativeID="ymo-page-heading" accessibilityRole="header" aria-level={1} style={styles.title}>{item.title}</ThemedText>
    <View nativeID="ymo-unavailable-panel" style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <AppIcon name={item.icon} size={48} color={theme.primary} />
      <ThemedText accessibilityRole="header" aria-level={2} style={styles.heading}>{item.heading}</ThemedText>
      <ThemedText themeColor="textSecondary">{item.detail}</ThemedText>
      {section === 'account' && <SessionPanel />}
      {(section === 'history'||section==='account') && <Link href={AppRoutes.booking.href} style={[styles.link,{color:theme.primary}]}>Kiểm tra chuyến đang chờ</Link>}
      <Link href={AppRoutes.home.href} style={[styles.link, { color: theme.primary }]}>Về trang chủ</Link>
      <Link href={AppRoutes.services.href} style={[styles.link, { color: theme.primary }]}>Khám phá dịch vụ</Link>
    </View>
  </PageShell>;
}
const styles = StyleSheet.create({
  title: { fontSize: 32, lineHeight: 42, fontWeight: '700' },
  heading: { fontSize: 23, lineHeight: 32, fontWeight: '700' },
  panel: { borderRadius: 24, borderWidth: 1, padding: 28, gap: 20, maxWidth: 640, width: '100%', alignSelf: 'center' },
  link: { fontSize: 16, fontWeight: '600', paddingVertical: 12 },
});
