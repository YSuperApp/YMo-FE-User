import { SessionProvider } from '@/features/session/session-provider';
import { BookingProvider } from '@/features/booking/booking-provider';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { holdSplashScreen, dismissSplashScreen } from '@/platform/splash';
import { Suspense } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import AppTabs from '@/components/app-tabs';
import { FeedbackState } from '@/components/brand/feedback-state';

export { AppError as ErrorBoundary } from '@/components/brand/app-error';
void holdSplashScreen();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const theme = useTheme();
  return <SafeAreaProvider>
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <View style={{ flex: 1, backgroundColor: theme.background }} onLayout={() => {
        void dismissSplashScreen();
      }}>
        <Suspense fallback={<FeedbackState kind="loading" title="Đang tải YMo" description="Vui lòng chờ trong giây lát." />}><SessionProvider><BookingProvider><AppTabs /></BookingProvider></SessionProvider></Suspense>
      </View>
    </ThemeProvider>
  </SafeAreaProvider>;
}
