import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { Suspense } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import AppTabs from '@/components/app-tabs';
import { FeedbackState } from '@/components/brand/feedback-state';

export { AppError as ErrorBoundary } from '@/components/brand/app-error';
if (Platform.OS !== 'web') void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const theme = useTheme();
  return <SafeAreaProvider>
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <View style={{ flex: 1, backgroundColor: theme.background }} onLayout={() => {
        if (Platform.OS !== 'web') void SplashScreen.hideAsync();
      }}>
        <Suspense fallback={<FeedbackState kind="loading" title="Đang tải YMo" description="Vui lòng chờ trong giây lát." />}><AppTabs /></Suspense>
      </View>
    </ThemeProvider>
  </SafeAreaProvider>;
}
