import {Image} from 'expo-image';
import {useEffect, useState} from 'react';
import {Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppIcon} from '@/components/brand/app-icon';
import {ThemedText} from '@/components/themed-text';
import {formatRouteDistance, formatRouteDuration} from '@/features/routes/route-model';
import type {RouteState} from '@/features/routes/route-state';
import type {FareQuote} from '@/features/quotes/quote-model';
import {formatFare, VehicleOptions, type JourneyDraft, type VehicleId} from './booking-model';
import {formatPickupTime} from './booking-schedule-model';

export function BookingConfirmModal({visible, journey, selected, guidance, quote, disabled, busy = false, scheduledPickupAt, onClose, onConfirm, onPayment}: {
  visible: boolean; journey: Pick<JourneyDraft, 'pickup' | 'destination'>; selected: VehicleId; guidance: RouteState;
  quote: FareQuote | null; disabled: boolean; busy?: boolean; onClose: () => void; onConfirm: () => void; onPayment: () => void;
  scheduledPickupAt?:string|null;
}) {
  const {width, height} = useWindowDimensions();
  const [now, setNow] = useState(Date.now);
  const expiry = quote?.expiresAt;
  useEffect(() => {
    if (!visible) return;
    const deadline=Math.min(...[expiry,scheduledPickupAt].filter((value):value is string=>!!value).map(Date.parse).filter(Number.isFinite));
    if(!Number.isFinite(deadline))return;
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, deadline - Date.now() + 25));
    return () => clearTimeout(timer);
  }, [visible, expiry,scheduledPickupAt]);
  const wide = width >= 768;
  const small = width < 480;
  const vehicle = VehicleOptions.find(item => item.id === selected)!;
  const mode = selected === 'motorbike' ? 'TWO_WHEELER' : 'DRIVE';
  const route = guidance.kind === 'ready' && guidance.route.travelMode === mode ? guidance.route : null;
  const quoteValid = !!quote && Date.parse(quote.expiresAt) > now;
  const scheduleValid=!scheduledPickupAt||Number.isFinite(Date.parse(scheduledPickupAt))&&Date.parse(scheduledPickupAt)>now;
  const canConfirm = !disabled && quoteValid && scheduleValid;
  return <Modal visible={visible} transparent animationType={Platform.OS === 'web' ? 'none' : 'fade'}
    onRequestClose={onClose} aria-label="Xác nhận đặt xe">
    <SafeAreaView nativeID="ymo-booking-confirm-backdrop" style={styles.backdrop}>
      <View nativeID="ymo-booking-confirm-dialog" accessibilityViewIsModal style={styles.dialog}>
        <View style={[styles.header, !wide && styles.mobileHeader]}>
          <View style={[styles.badge, !wide && styles.mobileBadge]}><AppIcon name="car" size={32} color="#0068F0" /></View>
          <View style={styles.headerCopy}>
            <ThemedText accessibilityRole="header" aria-level={2} style={[styles.heading, !wide && styles.mobileHeading]}>Xác nhận đặt xe</ThemedText>
            <ThemedText style={[styles.subtitle, !wide && styles.mobileSubtitle]}>Vui lòng kiểm tra lại thông tin chuyến đi trước khi xác nhận.</ThemedText>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Đóng" onPress={onClose} style={styles.close}>
            <AppIcon name="close" size={24} color="#263D60" />
          </Pressable>
        </View>
        <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll}
          contentContainerStyle={[styles.body, !wide && styles.mobileBody]}>
          {(wide || height >= 700) && <Image source={require('@/assets/booking/booking-confirm.png')} contentFit="contain" accessible={false}
            style={[styles.illustration, !wide && styles.mobileIllustration]} />}
          <View style={[styles.details, !wide && styles.mobileDetails]}>
            {scheduledPickupAt&&<View style={styles.stops}>
              <ThemedText style={styles.address}>Giờ đón: {formatPickupTime(scheduledPickupAt)}</ThemedText>
              <ThemedText style={styles.label}>Giá được giữ theo xác nhận này. YMo nhắc trước 30 phút, 10 phút và bắt đầu tìm tài xế khi đến giờ; thời gian đón phụ thuộc tài xế nhận chuyến.</ThemedText>
            </View>}
            {!scheduleValid&&<ThemedText accessibilityRole="alert" style={styles.expired}>Giờ đón đã qua. Vui lòng chọn lại thời gian.</ThemedText>}
            <View style={styles.stops}>
              {[journey.pickup, journey.destination].map((label, index) => <View key={index} style={styles.stop}>
                <View style={styles.marker}>{index === 0 ? <View style={styles.origin} /> : <AppIcon name="pin" size={23} color="#FF364D" />}</View>
                <View style={styles.stopCopy}><ThemedText style={styles.label}>{index === 0 ? 'Điểm đón' : 'Điểm đến'}</ThemedText>
                  <ThemedText style={styles.address}>{label}</ThemedText></View>
              </View>)}
            </View>
            <View style={styles.metrics}>
              <View style={styles.metric}>
                {!small && <AppIcon name="road" size={22} color="#35567F" />}
                <View style={styles.metricCopy}><ThemedText style={styles.label}>Quãng đường</ThemedText>
                  <ThemedText style={styles.metricValue}>{route ? formatRouteDistance(route.distanceMeters) : '—'}</ThemedText></View>
              </View>
              <View style={[styles.metric, styles.divider]}>
                {!small && <AppIcon name="clock" size={22} color="#35567F" />}
                <View style={styles.metricCopy}><ThemedText style={styles.label}>Thời gian dự kiến</ThemedText>
                  <ThemedText style={styles.metricValue}>{route ? formatRouteDuration(route.durationSeconds) : '—'}</ThemedText></View>
              </View>
              <View style={[styles.metric, styles.divider]}>
                {!small && <AppIcon name={vehicle.icon} size={22} color="#35567F" />}
                <View style={styles.metricCopy}><ThemedText style={styles.label}>Loại xe</ThemedText>
                  <ThemedText style={styles.metricValue}>{vehicle.name}</ThemedText></View>
              </View>
            </View>
            <View style={styles.fareRow}>
              <AppIcon name="wallet" size={25} color="#0068F0" />
              <ThemedText style={styles.fareLabel}>Cước phí dự kiến</ThemedText>
              <ThemedText accessibilityLiveRegion="polite" style={styles.fare}>{quoteValid ? formatFare(quote!.amount) : '—'}</ThemedText>
            </View>
            {!quoteValid && <ThemedText accessibilityLiveRegion="polite" style={styles.expired}>Báo giá đã hết hạn. Vui lòng cập nhật giá trước khi xác nhận.</ThemedText>}
            <Pressable accessibilityRole="button" accessibilityLabel="Phương thức thanh toán, tiền mặt" onPress={onPayment} disabled={busy} style={styles.payment}>
              <AppIcon name="wallet" size={23} color="#35567F" />
              <ThemedText style={styles.paymentLabel}>Phương thức thanh toán</ThemedText>
              {!small && <AppIcon name="cash" size={23} color="#19AD6C" />}
              <ThemedText style={styles.cash}>Tiền mặt</ThemedText><AppIcon name="chevron" size={20} color="#35567F" />
            </Pressable>
          </View>
        </ScrollView>
        <View style={[styles.footer, !wide && styles.mobileFooter]}>
          <Pressable accessibilityRole="button" onPress={onClose} style={[styles.cancel, !wide && styles.mobileButton]}>
            <ThemedText style={styles.cancelText}>Hủy</ThemedText>
          </Pressable>
          <Pressable nativeID="ymo-booking-confirm-action" accessibilityRole="button" disabled={!canConfirm}
            accessibilityState={{disabled: !canConfirm}} onPress={() => {
              if (!disabled && quote && Date.parse(quote.expiresAt) > Date.now()&&(!scheduledPickupAt||Date.parse(scheduledPickupAt)>Date.now())) onConfirm();
            }} style={({pressed}) => [styles.confirm, !wide && styles.mobileButton, {opacity: !canConfirm ? 0.5 : pressed ? 0.85 : 1}]}>
            <AppIcon name="check" size={25} color="#FFFFFF" />
            <ThemedText style={styles.confirmText}>{busy ? 'Đang xử lý…' : 'Xác nhận đặt xe'}</ThemedText>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  </Modal>;
}
const styles = StyleSheet.create({
  backdrop: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16, backgroundColor: '#142B5170'},
  dialog: {width: '100%', maxWidth: 860, maxHeight: '94%', backgroundColor: '#FFFFFF', borderRadius: 28, overflow: 'hidden', boxShadow: '0 20px 70px #122B4B30'},
  header: {flexDirection: 'row', alignItems: 'center', gap: 14, padding: 24, borderBottomWidth: 1, borderBottomColor: '#E8EFF8'},
  badge: {width: 54, height: 54, borderRadius: 16, backgroundColor: '#EAF3FF', alignItems: 'center', justifyContent: 'center'},
  headerCopy: {flex: 1, minWidth: 0, gap: 3}, heading: {fontSize: 25, lineHeight: 34, fontWeight: '800', color: '#162A4D', letterSpacing: -0.5},
  subtitle: {fontSize: 14, lineHeight: 22, color: '#5C6F8A'}, close: {width: 44, height: 44, borderRadius: 22, backgroundColor: '#EEF3FB', alignItems: 'center', justifyContent: 'center'},
  scroll: {flexGrow: 0, flexShrink: 1}, body: {flexDirection: 'row', alignItems: 'center', gap: 18, padding: 20},
  illustration: {width: 220, height: 260}, details: {flex: 1, minWidth: 0, gap: 12},
  stops: {borderWidth: 1, borderColor: '#DDE7F5', borderRadius: 16, padding: 12, gap: 14},
  stop: {flexDirection: 'row', alignItems: 'flex-start', gap: 9}, marker: {width: 22, minHeight: 24, alignItems: 'center', justifyContent: 'center'},
  origin: {width: 17, height: 17, borderWidth: 5, borderColor: '#0075FF', borderRadius: 9}, stopCopy: {flex: 1, minWidth: 0, gap: 2},
  label: {fontSize: 11, lineHeight: 16, color: '#5C6F8A'}, address: {fontSize: 14, lineHeight: 21, fontWeight: '700', color: '#162A4D'},
  metrics: {flexDirection: 'row', borderRadius: 14, backgroundColor: '#EFF5FF', paddingVertical: 12},
  metric: {flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 8},
  divider: {borderLeftWidth: 1, borderLeftColor: '#D7E4F7'}, metricCopy: {flexShrink: 1, gap: 3}, metricValue: {fontSize: 16, lineHeight: 23, fontWeight: '800'},
  fareRow: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, borderRadius: 14, backgroundColor: '#E2EEFF', padding: 14},
  fareLabel: {flex: 1, minWidth: 70, fontSize: 14, lineHeight: 21, fontWeight: '700'}, fare: {fontSize: 25, lineHeight: 34, fontWeight: '800', color: '#005CEC'},
  expired: {fontSize: 12, lineHeight: 19, color: '#5C6F8A'},
  payment: {minHeight: 52, borderWidth: 1, borderColor: '#DDE7F5', borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 8},
  paymentLabel: {flex: 1, minWidth: 0, fontSize: 13, lineHeight: 19, fontWeight: '700'}, cash: {fontSize: 13, lineHeight: 19, fontWeight: '600'},
  footer: {flexDirection: 'row', gap: 16, padding: 24, paddingTop: 14},
  cancel: {flex: 0.7, minHeight: 54, borderWidth: 1.5, borderColor: '#0068F0', borderRadius: 15, alignItems: 'center', justifyContent: 'center', padding: 12},
  cancelText: {fontSize: 17, lineHeight: 25, fontWeight: '700', color: '#0062EF'},
  confirm: {flex: 1, minHeight: 54, borderRadius: 15, backgroundColor: '#0062EF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 12},
  confirmText: {fontSize: 17, lineHeight: 25, fontWeight: '700', color: '#FFFFFF'},
  mobileHeader: {padding: 16, gap: 10}, mobileHeading: {fontSize: 21, lineHeight: 29},
  mobileBadge: {width: 44, height: 44, borderRadius: 13}, mobileSubtitle: {fontSize: 12, lineHeight: 18},
  mobileBody: {flexDirection: 'column', padding: 16, gap: 10}, mobileIllustration: {width: 130, height: 130}, mobileDetails: {flex: 0, width: '100%'},
  mobileFooter: {flexDirection: 'column-reverse', padding: 16, paddingTop: 8, gap: 10}, mobileButton: {flex: 0, width: '100%'},
});
