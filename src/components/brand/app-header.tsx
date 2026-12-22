import { useSession } from '@/features/session/session-provider';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { BrandMark } from './brand-mark';

export function GuestLabel() {
  const theme = useTheme();
  const { state } = useSession();
  return <View style={[styles.guest, { backgroundColor: theme.backgroundElement }]}><ThemedText type="small" themeColor="textSecondary">{state.status === 'active' ? 'Thử nghiệm' : 'Khách'}</ThemedText></View>;
}
export function AppHeader() {
  const theme = useTheme();
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ backgroundColor: theme.surface }}>
    <View style={[styles.header, { borderBottomColor: theme.border }]}><BrandMark /><GuestLabel /></View>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  header: { minHeight: 80, paddingHorizontal: Spacing.four, paddingVertical: Spacing.compact,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1,
    width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  guest: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, borderRadius: Radius.pill },
});
