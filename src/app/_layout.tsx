import { SessionProvider } from '@/features/session/session-provider';
import { BookingProvider } from '@/features/booking/booking-provider';
import { PickupFlowProvider } from '@/features/pickup/pickup-flow-provider';
import {CustomerNotificationsProvider} from '@/features/notifications/customer-notifications';
import { DefaultTheme, ThemeProvider } from 'expo-router';
import { holdSplashScreen, dismissSplashScreen } from '@/platform/splash';
import { Suspense } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/use-theme';
import { useBrandFonts } from '@/hooks/use-brand-fonts';
import AppTabs from '@/components/app-tabs';
import { FeedbackState } from '@/components/brand/feedback-state';

export { AppError as ErrorBoundary } from '@/components/brand/app-error';
void holdSplashScreen();

export default function RootLayout() {
  const theme = useTheme();
  const fontsReady = useBrandFonts();
  if (!fontsReady) return null;
  return <SafeAreaProvider>
    <ThemeProvider value={DefaultTheme}>
      <View style={{ flex: 1, backgroundColor: theme.background }} onLayout={() => {
        void dismissSplashScreen();
      }}>
        <Suspense fallback={<FeedbackState kind="loading" title="Đang tải YMo" description="Vui lòng chờ trong giây lát." />}><SessionProvider><CustomerNotificationsProvider><BookingProvider><PickupFlowProvider><AppTabs /></PickupFlowProvider></BookingProvider></CustomerNotificationsProvider></SessionProvider></Suspense>
      </View>
    </ThemeProvider>
  </SafeAreaProvider>;
}
