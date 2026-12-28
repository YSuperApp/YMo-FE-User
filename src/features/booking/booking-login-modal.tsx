import {Image} from 'expo-image';
import {Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppIcon} from '@/components/brand/app-icon';
import {ThemedText} from '@/components/themed-text';

export function BookingLoginModal({visible, onClose, onLogin}: {
  visible: boolean; onClose: () => void; onLogin: () => void;
}) {
  const {width} = useWindowDimensions();
  const wide = width >= 768;
  return <Modal visible={visible} transparent animationType={Platform.OS === 'web' ? 'none' : 'fade'}
    onRequestClose={onClose} aria-label="Đăng nhập để đặt xe">
    <SafeAreaView nativeID="ymo-booking-login-backdrop" style={styles.backdrop}>
      <View nativeID="ymo-booking-login-dialog" accessibilityViewIsModal
        style={[styles.dialog, !wide && styles.mobileDialog]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Đóng" onPress={onClose} style={styles.close}>
          <AppIcon name="close" size={25} color="#263D60" />
        </Pressable>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, !wide && styles.mobileContent]}
          keyboardShouldPersistTaps="handled">
          <Image source={require('@/assets/booking/booking-login.png')} contentFit="contain" accessible={false}
            style={[styles.illustration, !wide && styles.mobileIllustration]} />
          {wide && <View style={styles.divider} />}
          <View style={[styles.copy, !wide && styles.mobileCopy]}>
            <View style={styles.badge}><AppIcon name="car" size={36} color="#0068F0" /></View>
            <ThemedText nativeID="ymo-booking-login-heading" accessibilityRole="header" aria-level={2}
              style={[styles.heading, !wide && styles.mobileHeading]}>Đăng nhập để đặt xe</ThemedText>
            <ThemedText style={styles.description}>Bạn cần đăng nhập vào tài khoản YMo để xác thực thông tin và đặt xe nhanh chóng.</ThemedText>
            <Pressable nativeID="ymo-booking-login-action" accessibilityRole="button" onPress={onLogin}
              style={({pressed}) => [styles.login, {opacity: pressed ? 0.85 : 1}]}>
              <AppIcon name="login" size={27} color="#FFFFFF" />
              <ThemedText style={styles.loginText}>Đăng nhập ngay</ThemedText>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  </Modal>;
}
const styles = StyleSheet.create({
  backdrop: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#142B5170'},
  dialog: {width: '100%', maxWidth: 880, maxHeight: '92%', borderRadius: 30, overflow: 'hidden',
    backgroundColor: '#FFFFFF', boxShadow: '0 20px 70px #122B4B30'},
  content: {flexDirection: 'row', alignItems: 'center', padding: 32, paddingVertical: 44, gap: 28},
  illustration: {width: 300, height: 320}, divider: {width: 1, alignSelf: 'stretch', backgroundColor: '#DEE8F8', marginVertical: 12},
  copy: {flex: 1, minWidth: 0, gap: 17, paddingVertical: 8},
  badge: {width: 58, height: 58, borderRadius: 18, backgroundColor: '#EAF3FF', alignItems: 'center', justifyContent: 'center'},
  heading: {fontSize: 28, lineHeight: 39, letterSpacing: -0.6, fontWeight: '800', color: '#162A4D'},
  description: {fontSize: 16, lineHeight: 27, color: '#596780'},
  login: {minHeight: 58, marginTop: 8, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: '#0058ED'},
  loginText: {fontSize: 18, lineHeight: 27, fontWeight: '700', color: '#FFFFFF'},
  close: {position: 'absolute', top: 16, right: 16, zIndex: 2, width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#EEF3FB'},
  mobileDialog: {borderRadius: 24}, mobileContent: {flexDirection: 'column', padding: 24, paddingTop: 34, gap: 8},
  mobileIllustration: {width: 160, height: 160}, mobileCopy: {flex: 0, width: '100%', gap: 14},
  mobileHeading: {fontSize: 23, lineHeight: 32},
});
