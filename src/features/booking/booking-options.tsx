import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppIcon } from '@/components/brand/app-icon';
import { DetailModal } from '@/components/brand/detail-modal';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatFare, type VehicleId } from './booking-model';
import { VehicleSelector } from './vehicle-selector';
import type { FareQuote } from '@/features/quotes/quote-model';
import { routeFailureMessage, type RouteState, type VehicleFares } from '@/features/routes/route-state';

export function BookingOptions({ selected, onSelect, compact, guidance, fares, retryFares, authenticated, busy, blocked, uncertain, error, onConfirm, onLogin }: { selected:VehicleId; onSelect:(id:VehicleId)=>void; compact:boolean; guidance:RouteState; fares:VehicleFares; retryFares:()=>void; authenticated:boolean;busy:boolean;blocked:boolean;uncertain:boolean;error:string;onConfirm:(quote:FareQuote|null)=>void;onLogin:()=>void }) {
  const theme = useTheme();
  const [dialog, setDialog] = useState<'offers' | 'payment' | 'booking' | null>(null);
  const fare = fares[selected];
  const quote = fare.status === 'available' ? fare.quote : undefined;
  const expired = fare.status === 'expired';
  const loading = fare.status === 'loading';
  const hasMissingFare = Object.values(fares).some(item => item.status === 'expired' || item.status === 'unavailable');
  const disabled=busy||blocked||(!quote&&!uncertain);
  const dialogTitle = dialog === 'offers' ? 'Mã giảm giá / ưu đãi' : dialog === 'payment' ? 'Phương thức thanh toán' : 'Đặt xe';
  return <View nativeID="ymo-booking-options" style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border, padding: compact ? 12 : 28, gap: compact ? 12 : 20 }]}>
    <ThemedText accessibilityRole="header" aria-level={2} style={[styles.heading, { fontSize: compact ? 23 : 29, lineHeight: compact ? 30 : 38 }]}>Chọn loại xe</ThemedText>
    <VehicleSelector selected={selected} onSelect={id=>{if(!busy&&!uncertain)onSelect(id);}} compact={compact} fares={fares} />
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
      <ThemedText type="small" themeColor="textSecondary" style={styles.note}>{quote?(guidance.kind==='ready'&&guidance.minimumBillableDistanceMeters===2000?'Giá dự kiến theo loại xe và quãng đường (tối thiểu 2 km), chưa gồm ưu đãi. Báo giá có hiệu lực tối đa 5 phút.':'Giá dự kiến theo quãng đường và loại xe, chưa gồm ưu đãi. Báo giá có hiệu lực tối đa 5 phút.'):expired?'Báo giá đã hết hạn. Vui lòng tính lại.':loading?'Đang lấy báo giá từ hệ thống.':guidance.kind==='ready'?'Chưa có báo giá cho loại xe này. Vui lòng thử lại.':routeFailureMessage(guidance)}</ThemedText>
      {!!error&&<ThemedText accessibilityLiveRegion="polite" themeColor="textSecondary">{error}</ThemedText>}
      {hasMissingFare&&guidance.kind!=='unconfirmed'&&<Pressable accessibilityRole="button" disabled={busy||uncertain} onPress={retryFares} style={{minHeight:44,justifyContent:'center',alignSelf:'flex-start'}}><ThemedText type="linkPrimary">Tính lại giá</ThemedText></Pressable>}
      <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{disabled}} onPress={() => uncertain ? onConfirm(null) : setDialog('booking')}
        style={({ pressed }) => [styles.book, { opacity: disabled ? 0.5 : pressed ? 0.8 : 1, minHeight: compact ? 52 : 64 }]}>
        <AppIcon name="car" color="#FFFFFF" size={30} /><ThemedText style={styles.bookText}>{busy?'Đang xử lý…':uncertain?'Thử lại yêu cầu':'Đặt xe'}</ThemedText>
      </Pressable>
    </View>
    <DetailModal visible={dialog !== null} title={dialogTitle} onClose={() => setDialog(null)}>
      {dialog === 'offers' ? <>
        <AppIcon name="ticket" size={44} color="#E88700" />
        <ThemedText style={styles.dialogHeading}>Ưu đãi đang được cập nhật</ThemedText>
        <ThemedText themeColor="textSecondary">Ưu đãi chưa được áp dụng trong giai đoạn DEV.</ThemedText>
      </> : dialog === 'payment' ? <>
        <View style={[styles.payment, { borderColor: theme.primary, backgroundColor: theme.backgroundSelected }]}>
          <AppIcon name="cash" color={theme.primary} size={28} /><ThemedText style={styles.paymentName}>Tiền mặt</ThemedText><AppIcon name="check" color={theme.primary} />
        </View>
        <View aria-disabled style={[styles.payment, { borderColor: theme.border }]}>
          <AppIcon name="wallet" color={theme.textSecondary} size={28} /><ThemedText style={styles.paymentName}>Ví YMo</ThemedText><ThemedText type="small" themeColor="textSecondary">Sắp ra mắt</ThemedText>
        </View>
        <ThemedText themeColor="textSecondary">Giai đoạn DEV chỉ hỗ trợ ghi nhận tiền mặt; chưa thu tiền.</ThemedText>
      </> : <>
        <AppIcon name="car" size={44} color={theme.primary} />
        <ThemedText style={styles.dialogHeading}>{authenticated?'Xác nhận yêu cầu đặt xe':'Đăng nhập để đặt xe'}</ThemedText>
        <ThemedText themeColor="textSecondary">{authenticated?'Yêu cầu sẽ được lưu ở trạng thái chờ ghép tài xế. DEV chưa gửi chuyến đến tài xế, chưa thu tiền.':'Bạn cần đăng nhập để xác thực báo giá và đặt xe.'}</ThemedText>
        {authenticated&&quote&&<ThemedText style={styles.total}>{formatFare(quote.amount)} · Tiền mặt</ThemedText>}
      </>}
      <Pressable accessibilityRole="button" disabled={dialog==='booking'&&disabled} onPress={() => {const confirm=dialog==='booking';setDialog(null);if(confirm){if(authenticated)onConfirm(quote??null);else onLogin();}}} style={[styles.done, { backgroundColor: theme.primary }]}>
        <ThemedText style={{ color: theme.onPrimary, fontWeight: '700' }}>{dialog==='booking'?(authenticated?'Xác nhận đặt xe':'Đăng nhập'):'Đã hiểu'}</ThemedText>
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
