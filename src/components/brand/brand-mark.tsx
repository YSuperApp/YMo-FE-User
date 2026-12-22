import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { Radius, Spacing } from '@/constants/theme';
import { ThemedText } from '@/components/themed-text';

export function BrandMark() {
  return (
    <View style={styles.brand} accessibilityLabel="YMo, ứng dụng di chuyển" accessible>
      <Image source={require('@/assets/brand/ymo-logo.webp')} alt="YMo" accessibilityLabel="YMo" contentFit="contain" style={styles.logo} />
      <View>
        <ThemedText style={styles.wordmark}>YMo</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">Di chuyển cùng bạn</ThemedText>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: Spacing.compact },
  logo: { width: 48, height: 48, borderRadius: Radius.control, backgroundColor: '#FFFFFF' },
  wordmark: { fontSize: 24, lineHeight: 28, fontWeight: '800', letterSpacing: -0.8 },
});
