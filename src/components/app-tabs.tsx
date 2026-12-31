import { Tabs, usePathname } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/use-theme';
import { AppRoutes, PrimaryNavigation } from '@/navigation/routes';
import { NavigationChromeProvider, useNavigationChrome } from '@/navigation/navigation-chrome';
import { Fonts } from '@/constants/theme';
import { AppHeader } from './brand/app-header';
import { AppIcon } from './brand/app-icon';

const destinations = [...PrimaryNavigation, { route: AppRoutes.account, icon: 'person' }] as const;
export default function AppTabs() {
  return <NavigationChromeProvider><AppTabsContent /></NavigationChromeProvider>;
}
function AppTabsContent() {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const {detail}=useNavigationChrome();
  const isBooking = [AppRoutes.booking.href, AppRoutes.pickup.href].includes(usePathname() as '/booking' | '/pickup');
  return <View style={{ flex: 1, backgroundColor: colors.background }}>
    {!isBooking && !detail && <AppHeader />}
    <Tabs backBehavior="history" screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.text,
      tabBarLabelPosition: 'below-icon',
      tabBarLabelStyle: { fontFamily: Fonts.sans, fontSize: 12, fontWeight: '600' },
      tabBarStyle: { display:detail?'none':'flex',backgroundColor: colors.surface, borderTopColor: colors.border,
        height: 72 + insets.bottom, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 12) },
      tabBarHideOnKeyboard: true,
    }}>
      {destinations.map(({ route, icon }) => <Tabs.Screen key={route.name} name={route.name}
        options={{ title: route.label, tabBarIcon: ({ focused }) => <AppIcon name={icon} size={27} filled={focused} color={focused ? colors.primary : colors.text} /> }} />)}
      <Tabs.Screen name={AppRoutes.booking.name} options={{ href: null, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name={AppRoutes.pickup.name} options={{ href: null, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name={AppRoutes.legacyWallet.name} options={{ href: null }} />
      <Tabs.Screen name={AppRoutes.notifications.name} options={{ href: null, title: AppRoutes.notifications.label }} />
    </Tabs>
  </View>;
}
