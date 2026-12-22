import { NativeTabs } from 'expo-router/native-tabs';
import { View } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { AppRoutes } from '@/navigation/routes';
import { AppHeader } from './brand/app-header';

export default function AppTabs() {
  const colors = useTheme();
  return <View style={{ flex: 1, backgroundColor: colors.background }}>
    <AppHeader />
    <NativeTabs backgroundColor={colors.surface} indicatorColor={colors.backgroundSelected}
      labelStyle={{ selected: { color: colors.primary } }}>
      <NativeTabs.Trigger name={AppRoutes.home.name}>
        <NativeTabs.Trigger.Label>{AppRoutes.home.label}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={require('@/assets/images/tabIcons/home.png')} renderingMode="template" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name={AppRoutes.services.name}>
        <NativeTabs.Trigger.Label>{AppRoutes.services.label}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={require('@/assets/images/tabIcons/explore.png')} renderingMode="template" />
      </NativeTabs.Trigger>
    </NativeTabs>
  </View>;
}
