import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

export function BrandMark() {
  return <View accessible accessibilityLabel="YMo. Move Your Way." style={styles.brand}>
    <Image source={require('@/assets/brand/ymo-logo-transparent.png')} contentFit="contain" style={styles.logo} />
  </View>;
}
const styles = StyleSheet.create({
  brand: { alignItems: 'flex-start', justifyContent: 'center' },
  logo: { width: 172, height: 68 },
});
