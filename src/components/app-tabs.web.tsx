import { usePathname } from 'expo-router';
import { Tabs, TabList, TabTrigger, TabSlot, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaxContentWidth } from '@/constants/theme';
import { AppRoutes, PrimaryNavigation } from '@/navigation/routes';
import { NavigationChromeProvider, useNavigationChrome } from '@/navigation/navigation-chrome';
import { useTheme } from '@/hooks/use-theme';
import { ThemedText } from './themed-text';
import { AppHeader, HeaderActions } from './brand/app-header';
import { BrandMark } from './brand/brand-mark';
import { AppIcon, type AppIconName } from './brand/app-icon';

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> & Pick<ComponentProps<typeof Pressable>, 'ref'> & {
  icon: AppIconName; desktopLabel?: string; account?: boolean; hidden?: boolean;
};
function TabButton({ children, isFocused, icon, desktopLabel, account, hidden, ...props }: TabButtonProps) {
  const theme = useTheme();
  return <Pressable {...props} aria-current={isFocused ? 'page' : undefined}
    nativeID={account ? 'ymo-account-tab' : undefined}
    style={({ pressed }) => [styles.tab, hidden && styles.hidden, { opacity: pressed ? 0.75 : 1 }]}>
    <View testID="nav-icon"><AppIcon name={icon} size={27} filled={isFocused} color={isFocused ? theme.primary : theme.text} /></View>
    <View testID="desktop-nav-icon"><AppIcon name={icon} size={18} filled={isFocused} color={isFocused ? theme.primary : theme.text} /></View>
    <ThemedText testID="mobile-label" style={[styles.label, { color: isFocused ? theme.primary : theme.text }]}>{children}</ThemedText>
    <ThemedText testID="desktop-label" style={[styles.label, { color: isFocused ? theme.primary : theme.text }]}>{desktopLabel ?? children}</ThemedText>
    {isFocused && <View testID="active-underline" style={[styles.underline, { backgroundColor: theme.primary }]} />}
  </Pressable>;
}
// TabTrigger elements must remain direct children for Expo Router discovery.
function NavigationBar({ children, style, ...props }: ViewProps) {
  const theme = useTheme();
  return <SafeAreaView {...props} nativeID="ymo-navigation" edges={['left', 'right']}
    style={[style, styles.bar, { backgroundColor: theme.surface, borderColor: theme.border }]}>
    <View nativeID="ymo-navigation-inner" style={styles.inner}>
      <View nativeID="ymo-navigation-brand" style={styles.brand}><BrandMark /></View>
      {children}
      <View nativeID="ymo-navigation-actions" style={styles.actions}><HeaderActions /></View>
    </View>
  </SafeAreaView>;
}
export default function AppTabs() {
  return <NavigationChromeProvider><AppTabsContent /></NavigationChromeProvider>;
}
function AppTabsContent() {
  const theme = useTheme();
  const {detail}=useNavigationChrome();
  const isBooking = [AppRoutes.booking.href, AppRoutes.pickup.href].includes(usePathname() as '/booking' | '/pickup');
  return <Tabs nativeID={detail?'ymo-trip-detail-shell':isBooking ? 'ymo-booking-shell' : undefined} options={{ backBehavior: 'fullHistory' }} style={{ flex: 1, backgroundColor: theme.background }}>
    <View nativeID="ymo-mobile-header"><AppHeader /></View>
    <TabList asChild>
      <NavigationBar>
        {PrimaryNavigation.map(({ route, icon, desktopLabel }) => <TabTrigger key={route.name} name={route.name} href={route.href} asChild>
          <TabButton icon={icon} desktopLabel={desktopLabel}>{route.label}</TabButton>
        </TabTrigger>)}
        <TabTrigger name={AppRoutes.account.name} href={AppRoutes.account.href} asChild><TabButton icon="person" account>{AppRoutes.account.label}</TabButton></TabTrigger>
        <TabTrigger name={AppRoutes.booking.name} href={AppRoutes.booking.href} asChild><TabButton icon="car" hidden>{AppRoutes.booking.label}</TabButton></TabTrigger>
        <TabTrigger name={AppRoutes.pickup.name} href={AppRoutes.pickup.href} asChild><TabButton icon="pin" hidden>{AppRoutes.pickup.label}</TabButton></TabTrigger>
        <TabTrigger name={AppRoutes.legacyWallet.name} href={AppRoutes.legacyWallet.href} asChild><TabButton icon="car" hidden>{AppRoutes.legacyWallet.label}</TabButton></TabTrigger>
        <TabTrigger name={AppRoutes.notifications.name} href={AppRoutes.notifications.href} asChild><TabButton icon="bell" hidden>{AppRoutes.notifications.label}</TabButton></TabTrigger>
      </NavigationBar>
    </TabList>
    <TabSlot style={{ flex: 1 }} />
  </Tabs>;
}
const styles = StyleSheet.create({
  bar: { borderBottomWidth: 1, zIndex: 10 },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', minHeight: 68,
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 32, gap: 16 },
  brand: { flex: 1 }, actions: { flex: 1, alignItems: 'flex-end' },
  tab: { minHeight: 60, position: 'relative', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 12 },
  label: { fontSize: 16, fontWeight: '700', lineHeight: 24 },
  underline: { position: 'absolute', left: 14, right: 14, bottom: 7, height: 3, borderRadius: 2 },
  hidden: { display: 'none' },
});
