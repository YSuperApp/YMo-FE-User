import { useState } from 'react';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaxContentWidth } from '@/constants/theme';
import { AppRoutes } from '@/navigation/routes';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { useSession } from '@/features/session/session-provider';
import { BrandMark } from './brand-mark';
import { AppIcon } from './app-icon';
import { DetailModal } from './detail-modal';

export function HeaderActions() {
  const theme = useTheme();
  const { state } = useSession();
  const [notifications, setNotifications] = useState(false);
  return <View style={styles.actions}>
    <Pressable accessibilityRole="button" accessibilityLabel="Thông báo" hitSlop={4} onPress={() => setNotifications(true)}
      style={[styles.action, { backgroundColor: theme.background }]}><AppIcon name="bell" size={22} /></Pressable>
    <Link href={AppRoutes.account.href} asChild><Pressable accessibilityRole="link" accessibilityLabel="Tài khoản" hitSlop={4} style={styles.action}>
      <View style={styles.avatar}><AppIcon name="person" filled size={26} color="#FFFFFF" /></View>
      {state.status === 'active' && <View accessible accessibilityLabel="Phiên thử nghiệm đang hoạt động" style={styles.sessionIndicator} />}
    </Pressable></Link>
    <DetailModal visible={notifications} title="Thông báo" onClose={() => setNotifications(false)}>
      <AppIcon name="bell" size={42} color={theme.primary} />
      <ThemedText style={styles.emptyTitle}>Chưa có thông báo mới</ThemedText>
      <ThemedText themeColor="textSecondary">Thông tin về chuyến đi và ưu đãi sẽ xuất hiện tại đây.</ThemedText>
    </DetailModal>
  </View>;
}
export function AppHeader() {
  const theme = useTheme();
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ backgroundColor: theme.surface }}>
    <View style={styles.header}><BrandMark /><HeaderActions /></View>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  header: { minHeight: 64, paddingHorizontal: 16, paddingVertical: 2, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center', width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#0876F9', alignItems: 'center', justifyContent: 'center', boxShadow: 'inset 0 -3px 8px #0038B224' },
  action: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  sessionIndicator: { position: 'absolute', right: 1, bottom: 1, width: 12, height: 12, borderRadius: 6, backgroundColor: '#FF9400', borderWidth: 2, borderColor: '#FFFFFF' },
  emptyTitle: { fontSize: 22, fontWeight: '700' },
});
