import type { PropsWithChildren } from 'react';
import { Platform, ScrollView, StyleSheet } from 'react-native';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLayoutMode } from '@/hooks/use-layout-mode';

export function PageShell({ children }: PropsWithChildren) {
  const theme = useTheme();
  const { wide, compact } = useLayoutMode();
  return <ScrollView showsVerticalScrollIndicator={false} nativeID="ymo-page" role="main" style={{ flex: 1, backgroundColor: theme.background }} contentContainerStyle={[styles.page, {
    paddingHorizontal: compact ? Spacing.three : Spacing.five,
    paddingTop: compact ? Spacing.four : Spacing.section,
    paddingBottom: Platform.OS === 'web' ? (wide ? Spacing.section : 112) : BottomTabInset + Spacing.section,
  }]}>{children}</ScrollView>;
}
const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', gap: Spacing.five },
});
