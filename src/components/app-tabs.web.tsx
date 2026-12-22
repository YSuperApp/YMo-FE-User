import { Tabs, TabList, TabTrigger, TabSlot, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { AppRoutes } from '@/navigation/routes';
import { useTheme } from '@/hooks/use-theme';
import { ThemedText } from './themed-text';
import { AppHeader, GuestLabel } from './brand/app-header';
import { BrandMark } from './brand/brand-mark';
import { AppIcon, type AppIconName } from './brand/app-icon';

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> & Pick<ComponentProps<typeof Pressable>, 'ref'> & { icon: AppIconName };
function TabButton({ children, isFocused, icon, ...props }: TabButtonProps) {
  const theme = useTheme();
  return <Pressable {...props} aria-current={isFocused ? 'page' : undefined} style={({ pressed }) => [styles.tab, {
    backgroundColor: isFocused ? theme.backgroundSelected : 'transparent', opacity: pressed ? 0.75 : 1,
  }]}>
    <AppIcon name={icon} color={isFocused ? theme.primary : theme.textSecondary} />
    <ThemedText type="smallBold" style={{ color: isFocused ? theme.primary : theme.textSecondary }}>{children}</ThemedText>
  </Pressable>;
}
// TabTrigger elements must be direct children of this slot component for Router discovery.
function NavigationBar({ children, style, ...props }: ViewProps) {
  const theme = useTheme();
  return <SafeAreaView {...props} nativeID="ymo-navigation" edges={['top', 'left', 'right']}
    style={[style, styles.bar, { backgroundColor: theme.surface, borderColor: theme.border }]}>
    <View nativeID="ymo-navigation-inner" style={styles.inner}>
      <View nativeID="ymo-navigation-brand" style={styles.side}><BrandMark /></View>
      {children}
      <View nativeID="ymo-navigation-guest" style={[styles.side, styles.guestSide]}><GuestLabel /></View>
    </View>
  </SafeAreaView>;
}
export default function AppTabs() {
  const theme = useTheme();
  // Preserve each browser visit, including repeated tab visits, for Back/Forward.
  return <Tabs options={{ backBehavior: 'fullHistory' }} style={{ flex: 1, backgroundColor: theme.background }}>
    <View nativeID="ymo-mobile-header"><AppHeader /></View>
    <TabList asChild>
      <NavigationBar>
        <TabTrigger name={AppRoutes.home.name} href={AppRoutes.home.href} asChild><TabButton icon="home">{AppRoutes.home.label}</TabButton></TabTrigger>
        <TabTrigger name={AppRoutes.services.name} href={AppRoutes.services.href} asChild><TabButton icon="services">{AppRoutes.services.label}</TabButton></TabTrigger>
      </NavigationBar>
    </TabList>
    <TabSlot style={{ flex: 1 }} />
  </Tabs>;
}
const styles = StyleSheet.create({
  bar: { borderBottomWidth: 1, zIndex: 10, alignItems: 'center', flexDirection: 'column' },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', minHeight: 80,
    flexDirection: 'row', gap: Spacing.compact, alignItems: 'center', paddingHorizontal: Spacing.five, paddingVertical: Spacing.compact },
  side: { flex: 1 }, guestSide: { alignItems: 'flex-end' },
  tab: { minHeight: 48, flexDirection: 'row', gap: Spacing.two, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: Spacing.four, borderRadius: Radius.control },
});
