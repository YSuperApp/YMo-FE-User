import { Link } from 'expo-router';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabInset } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLayoutMode } from '@/hooks/use-layout-mode';
import { AnchoredOverlayHost, AnchoredOverlayScrollView } from '@/components/brand/anchored-overlay';
import { AppRoutes } from '@/navigation/routes';
import { HomeHero } from './home-hero';
import { HomeBookingCard } from './home-booking-card';
import { PromotionCarousel } from './promotion-carousel';
import { FeatureGrid } from './feature-grid';
import { styles } from './home.styles';
export function HomeScreen() {
  const theme = useTheme();
  const { compact, wide } = useLayoutMode();
  const insets = useSafeAreaInsets();
  return (
    <AnchoredOverlayHost><AnchoredOverlayScrollView
      nativeID="ymo-home"
      role="main"
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{
        paddingBottom:
          Platform.OS === 'web'
            ? wide
              ? 48
              : 112
            : BottomTabInset + insets.bottom + 32,
      }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      {Platform.OS !== 'web' && <HomeHero compact={compact} />}
      <View
        nativeID="ymo-home-body"
        style={[styles.body, { paddingHorizontal: compact ? 14 : 32 }]}
      >
        {Platform.OS === 'web' ? (
          <View nativeID="ymo-home-intro">
            <HomeHero compact={compact} />
            <HomeBookingCard compact={compact} />
          </View>
        ) : <HomeBookingCard compact={compact} />}
        <PromotionCarousel compact={compact} />
        <FeatureGrid />
        <Link
          href={AppRoutes.services.href}
          accessibilityRole="link"
          style={[styles.servicesLink, { color: theme.textSecondary }]}
        >
          {'Khám phá dịch vụ YMo →'}
        </Link>
      </View>
    </AnchoredOverlayScrollView></AnchoredOverlayHost>
  );
}
