import {Image} from 'expo-image';
import {Pressable, StyleSheet, View} from 'react-native';
import {AppIcon} from '@/components/brand/app-icon';
import {ThemedText} from '@/components/themed-text';

export function BookingBanner({onBack}: {onBack: () => void}) {
  return <View nativeID="ymo-booking-titlebar" style={styles.banner}>
    <View style={styles.inner}>
      <Image source={require('@/assets/booking/booking-banner.png')} contentFit="contain" style={styles.art} accessible={false} />
      <View nativeID="ymo-booking-heading-row" style={styles.headingRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={onBack} style={styles.back}>
          <AppIcon name="back" size={25} color="#FFFFFF" />
        </Pressable>
        <View style={styles.copy}>
          <ThemedText nativeID="ymo-booking-heading" accessibilityRole="header" aria-level={1} style={styles.heading}>Xác nhận đặt xe</ThemedText>
          <ThemedText style={styles.subtitle}>Kiểm tra thông tin chuyến đi và chọn loại xe phù hợp</ThemedText>
        </View>
      </View>
    </View>
  </View>;
}
const styles = StyleSheet.create({
  banner: {height: 168, backgroundColor: '#056FF3', overflow: 'hidden'},
  inner: {width: '100%', maxWidth: 1120, alignSelf: 'center', height: '100%', position: 'relative'},
  art: {position: 'absolute', right: -10, top: -76, width: 620, height: 207},
  headingRow: {flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingHorizontal: 18, paddingTop: 22},
  back: {width: 40, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF29', borderRadius: 12},
  copy: {flex: 1, gap: 3, minWidth: 0}, heading: {fontSize: 28, lineHeight: 36, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.6},
  subtitle: {fontSize: 12, lineHeight: 19, color: '#F2F8FF', maxWidth: 460},
});
