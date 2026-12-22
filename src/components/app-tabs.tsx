import { NativeTabs } from 'expo-router/native-tabs';
import { View } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { AppHeader } from './brand/app-header';

export default function AppTabs() {
  const colors = useTheme();
  return <View style={{ flex: 1, backgroundColor: colors.background }}>
    <AppHeader />
    <NativeTabs backgroundColor={colors.surface} indicatorColor={colors.backgroundSelected}
      labelStyle={{ selected: { color: colors.primary } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Trang chủ</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={require('@/assets/images/tabIcons/home.png')} renderingMode="template" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="explore">
        <NativeTabs.Trigger.Label>Dịch vụ</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={require('@/assets/images/tabIcons/explore.png')} renderingMode="template" />
      </NativeTabs.Trigger>
    </NativeTabs>
  </View>;
}
