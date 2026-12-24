import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppIcon } from '@/components/brand/app-icon';
import { DetailModal } from '@/components/brand/detail-modal';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatFare, type VehicleId } from './booking-model';
import { VehicleSelector } from './vehicle-selector';
import type { RouteState } from '@/features/routes/use-journey-route';

export function BookingOptions({ selected, onSelect, compact, guidance, retry }: { selected:VehicleId; onSelect:(id:VehicleId)=>void; compact:boolean; guidance:RouteState; retry:()=>void }) {
  const theme = useTheme();
  const [dialog, setDialog] = useState<'offers' | 'payment' | 'booking' | null>(null);
  const quotes=guidance.kind==='ready'?guidance.quotes:[];
  const quote=quotes.find(item=>item.serviceId===selected);
  const expired=guidance.kind==='ready'&&guidance.fareStatus==='expired';
  const loading=guidance.kind==='loading';
  const dialogTitle = dialog === 'offers' ? 'Mã giảm giá / ưu đãi' : dialog === 'payment' ? 'Phương thức thanh toán' : 'Đặt xe';
  return <View nativeID="ymo-booking-options" style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border, padding: compact ? 12 : 28, gap: compact ? 12 : 20 }]}>
    <ThemedText accessibilityRole="header" aria-level={2} style={[styles.heading, { fontSize: compact ? 23 : 29, lineHeight: compact ? 30 : 38 }]}>Chọn loại xe</ThemedText>
    <VehicleSelector selected={selected} onSelect={onSelect} compact={compact} quotes={quotes} loading={loading} />
    <View style={[styles.preferences, compact && { marginTop: 0, gap: 6 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Mã giảm giá / ưu đãi, chưa áp dụng" onPress={() => setDialog('offers')}
        style={[styles.preference, { backgroundColor: theme.surface, borderColor: theme.border }, compact && styles.compactPreference]}>
        <AppIcon name="ticket" color="#E88700" size={26} />
        <ThemedText style={[styles.preferenceName, { fontSize: compact ? 13 : 16 }]}>Mã giảm giá / ưu đãi</ThemedText>
        <ThemedText type="small" themeColor="primary">Chưa áp dụng</ThemedText><AppIcon name="chevron" size={19} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Phương thức thanh toán, tiền mặt" onPress={() => setDialog('payment')}
        style={[styles.preference, { backgroundColor: theme.surface, borderColor: theme.border }, compact && styles.compactPreference]}>
        <AppIcon name="wallet" color="#E88700" size={26} />
        <ThemedText style={[styles.preferenceName, { fontSize: compact ? 13 : 16 }]}>Phương thức thanh toán</ThemedText>
        <ThemedText type="small">Tiền mặt</ThemedText><AppIcon name="chevron" size={19} />
      </Pressable>
    </View>
    <View style={[styles.summary, { borderTopColor: theme.border }, compact && { marginTop: 4, paddingTop: 12, gap: 8 }]}>
      <View style={styles.totalRow}>
        <ThemedText style={styles.totalLabel}>Tạm tính</ThemedText>
        <ThemedText testID="booking-total" accessibilityLiveRegion="polite" style={[styles.total, { color: theme.primary }]}>{quote?formatFare(quote.amount):loading?'Đang tính…':'—'}</ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={styles.note}>{quote?(guidance.kind==='ready'&&guidance.minimumBillableDistanceMeters===2000?'Giá dự kiến theo loại xe và quãng đường (tối thiểu 2 km), chưa gồm ưu đãi. Báo giá có hiệu lực tối đa 5 phút.':'Giá dự kiến theo quãng đường và loại xe, chưa gồm ưu đãi. Báo giá có hiệu lực tối đa 5 phút.'):expired?'Báo giá đã hết hạn. Vui lòng tính lại.':loading?'Đang lấy báo giá từ hệ thống.':'Chưa có báo giá. Vui lòng kiểm tra lại hành trình.'}</ThemedText>
      {!quote&&!loading&&guidance.kind==='ready'&&<Pressable accessibilityRole="button" onPress={retry} style={{minHeight:44,justifyContent:'center',alignSelf:'flex-start'}}><ThemedText type="linkPrimary">Tính lại giá</ThemedText></Pressable>}
      <Pressable accessibilityRole="button" disabled={!quote} accessibilityState={{disabled:!quote}} onPress={() => setDialog('booking')}
        style={({ pressed }) => [styles.book, { opacity: !quote ? 0.5 : pressed ? 0.8 : 1, minHeight: compact ? 52 : 64 }]}>
        <AppIcon name="car" color="#FFFFFF" size={30} /><ThemedText style={styles.bookText}>Đặt xe</ThemedText>
      </Pressable>
    </View>
    <DetailModal visible={dialog !== null} title={dialogTitle} onClose={() => setDialog(null)}>
      {dialog === 'offers' ? <>
        <AppIcon name="ticket" size={44} color="#E88700" />
        <ThemedText style={styles.dialogHeading}>Ưu đãi đang được cập nhật</ThemedText>
        <ThemedText themeColor="textSecondary">Các chương trình và điều kiện áp dụng sẽ hiển thị khi dịch vụ đặt xe sẵn sàng.</ThemedText>
      </> : dialog === 'payment' ? <>
        <View style={[styles.payment, { borderColor: theme.primary, backgroundColor: theme.backgroundSelected }]}>
          <AppIcon name="cash" color={theme.primary} size={28} /><ThemedText style={styles.paymentName}>Tiền mặt</ThemedText><AppIcon name="check" color={theme.primary} />
        </View>
        <View aria-disabled style={[styles.payment, { borderColor: theme.border }]}>
          <AppIcon name="wallet" color={theme.textSecondary} size={28} /><ThemedText style={styles.paymentName}>Ví YMo</ThemedText><ThemedText type="small" themeColor="textSecondary">Sắp ra mắt</ThemedText>
        </View>
        <ThemedText themeColor="textSecondary">Phương thức thanh toán sẽ được xác nhận khi dịch vụ đặt xe sẵn sàng.</ThemedText>
      </> : <>
        <AppIcon name="car" size={44} color={theme.primary} />
        <ThemedText style={styles.dialogHeading}>Dịch vụ đặt xe sắp ra mắt</ThemedText>
        <ThemedText themeColor="textSecondary">Bạn có thể xem và lựa chọn phương tiện. Hệ thống chưa tiếp nhận chuyến đi ở phiên bản này.</ThemedText>
      </>}
      <Pressable accessibilityRole="button" onPress={() => setDialog(null)} style={[styles.done, { backgroundColor: theme.primary }]}>
        <ThemedText style={{ color: theme.onPrimary, fontWeight: '700' }}>Đã hiểu</ThemedText>
      </Pressable>
    </DetailModal>
  </View>;
}
const styles = StyleSheet.create({
  panel: { flex: 1, minWidth: 0, borderRadius: 28, borderWidth: 1, gap: 20, boxShadow: '0 3px 12px #1424410A' },
  heading: { fontWeight: '700', lineHeight: 38, letterSpacing: -0.7 },
  preferences: { marginTop: 8, gap: 8 },
  preference: { borderWidth: 1, borderRadius: 18, minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, boxShadow: '0 3px 10px #14244109' },
  preferenceName: { flex: 1, minWidth: 0, fontWeight: '600', lineHeight: 22 },
  compactPreference: { minHeight: 48, paddingHorizontal: 10, paddingVertical: 6, gap: 8 },
  summary: { borderTopWidth: 1, marginTop: 12, paddingTop: 18, gap: 12 }, totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  totalLabel: { fontSize: 18 }, total: { fontSize: 27, lineHeight: 34, fontWeight: '700' }, note: { fontSize: 12, lineHeight: 18 },
  book: { minHeight: 64, backgroundColor: '#0055EB', borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 6 },
  bookText: { color: '#FFFFFF', fontSize: 23, fontWeight: '700' }, dialogHeading: { fontSize: 23, fontWeight: '700', lineHeight: 32 },
  payment: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, padding: 14, borderWidth: 1, borderRadius: 16 }, paymentName: { flex: 1, fontWeight: '600' },
  done: { minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
