import { Image } from 'expo-image';

import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AppIcon } from '@/components/brand/app-icon';

import { styles } from './home.styles';

export function HomeHero({ compact }: { compact: boolean }) {
  const { width } = useWindowDimensions();
  return (
    <View
      nativeID="ymo-home-hero"
      style={[
        styles.hero,
        { minHeight: compact ? 300 : 380, paddingBottom: compact ? 76 : 112 },
      ]}
    >
      <Image
        source={require('@/assets/brand/ymo-city-hero.jpg')}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition="right center"
      />
      <Image
        nativeID="ymo-hero-wave-desktop"
        source={require('@/assets/home/hero-wave.svg')}
        style={[
          StyleSheet.absoluteFill,
          { display: compact ? 'none' : 'flex', width: '110%' },
        ]}
        contentFit="fill"
      />
      <Image
        nativeID="ymo-hero-wave-mobile"
        source={require('@/assets/home/hero-wave-mobile.svg')}
        style={[
          StyleSheet.absoluteFill,
          { display: compact ? 'flex' : 'none' },
        ]}
        contentFit="fill"
      />
      <Image
        nativeID="ymo-hero-wave-bottom"
        source={require('@/assets/home/hero-bottom-wave.svg')}
        style={styles.heroBottomWave}
        contentFit="fill"
      />
      <View
        nativeID="ymo-hero-copy"
        style={[
          styles.heroInner,
          {
            paddingHorizontal: compact ? 24 : 32,
            paddingTop: compact ? 28 : 48,
          },
        ]}
      >
        <ThemedText
          nativeID="ymo-home-heading"
          accessibilityRole="header"
          aria-level={1}
          style={[
            styles.heroTitle,
            { fontSize: compact ? 27 : 42, lineHeight: compact ? 35 : 50 },
          ]}
        >
          {'Đặt xe nhanh chóng\nDi chuyển an toàn\nMọi lúc, mọi nơi'}
        </ThemedText>
        <View
          nativeID="ymo-hero-benefits"
          style={[
            styles.heroBenefits,
            Platform.OS !== 'web' &&
              !compact && { maxWidth: width < 1024 ? 380 : 510 },
          ]}
        >
          {(
            [
              { icon: 'bolt', label: 'Đặt xe tức thì' },
              { icon: 'shield', label: 'An toàn, tin cậy' },
              { icon: 'percent', label: 'Chi phí minh bạch' },
            ] as const
          ).map((item) => (
            <View key={item.label} style={styles.heroBenefit}>
              <View style={styles.heroBenefitIcon}>
                <AppIcon name={item.icon} outline color="#FFFFFF" size={22} />
              </View>
              <ThemedText style={styles.white}>{item.label}</ThemedText>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
