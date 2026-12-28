import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabInset } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLayoutMode } from '@/hooks/use-layout-mode';
import { AnchoredOverlayHost, AnchoredOverlayScrollView } from '@/components/brand/anchored-overlay';
import { HomeHero } from './home-hero';
import { HomeBookingCard } from './home-booking-card';
import { PromotionCarousel } from './promotion-carousel';
import { FeatureGrid } from './feature-grid';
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
      <HomeHero compact={compact} />
      <View
        nativeID="ymo-home-body"
        style={{width:'100%',maxWidth:1200,alignSelf:'center',paddingHorizontal:compact?12:32,gap:24}}
      >
        <HomeBookingCard compact={compact} />
        <FeatureGrid />
        <PromotionCarousel compact={compact} />
      </View>
    </AnchoredOverlayScrollView></AnchoredOverlayHost>
  );
}
