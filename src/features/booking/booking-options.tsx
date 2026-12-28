import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppIcon } from '@/components/brand/app-icon';
import { DetailModal } from '@/components/brand/detail-modal';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatFare, type JourneyDraft, type VehicleId } from './booking-model';
import { VehicleSelector } from './vehicle-selector';
import type { FareQuote } from '@/features/quotes/quote-model';
import { routeFailureMessage, type RouteState, type VehicleFares } from '@/features/routes/route-state';
import type {RouteMode} from '@/features/routes/route-model';
import {BookingLoginModal} from './booking-login-modal';
import {BookingConfirmModal} from './booking-confirm-modal';

export function BookingOptions({ journey, selected, onSelect, compact, guidance, fares, routes, retryFares, authenticated, busy, blocked, uncertain, error, onConfirm, onLogin }: { journey:JourneyDraft; selected:VehicleId; onSelect:(id:VehicleId)=>void; compact:boolean; guidance:RouteState; fares:VehicleFares; routes?: Partial<Record<RouteMode,RouteState>>; retryFares:()=>void; authenticated:boolean;busy:boolean;blocked:boolean;uncertain:boolean;error:string;onConfirm:(quote:FareQuote|null)=>void;onLogin:()=>void }) {
  const theme = useTheme();
  const [dialog, setDialog] = useState<'offers' | 'payment' | 'booking' | null>(null);
  const fare = fares[selected];
  const quote = fare.status === 'available' ? fare.quote : undefined;
  const expired = fare.status === 'expired';
  const loading = fare.status === 'loading';
  const hasMissingFare = Object.values(fares).some(item => item.status === 'expired' || item.status === 'unavailable');
  const disabled=busy||blocked||(!quote&&!uncertain);
  const dialogTitle = dialog === 'offers' ? 'Mã giảm giá / ưu đãi' : dialog === 'payment' ? 'Phương thức thanh toán' : 'Đặt xe';
  function selectVehicle(id: VehicleId) {
    if (busy || uncertain) return;
    onSelect(id);
    if (fares[id].status === 'expired') retryFares();
  }
  return <View nativeID="ymo-booking-options" style={[styles.panel, { backgroundColor: theme.surface }]}>
    <View nativeID="ymo-booking-option-heading" style={styles.headingRow}><View style={styles.headingIcon}><AppIcon name="car" size={24} color="#0075FF" /></View>
      <ThemedText accessibilityRole="header" aria-level={2} style={styles.heading}>Chọn loại xe</ThemedText></View>
    <VehicleSelector selected={selected} onSelect={selectVehicle} compact={compact} fares={fares} routes={routes} />
    <View nativeID="ymo-booking-preferences" style={styles.preferences}>
      <Pressable accessibilityRole="button" accessibilityLabel="Mã giảm giá / ưu đãi, chưa áp dụng" onPress={() => setDialog('offers')}
        style={styles.preference}>
        <AppIcon name="ticket" color="#FF9400" size={23} />
        <ThemedText style={styles.preferenceName}>Mã giảm giá / Ưu đãi</ThemedText>
        <ThemedText style={styles.preferenceValue} themeColor="primary">Chưa áp dụng</ThemedText><AppIcon name="chevron" size={18} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Phương thức thanh toán, tiền mặt" onPress={() => setDialog('payment')}
        style={styles.preference}>
        <AppIcon name="wallet" color="#0075FF" size={23} />
        <ThemedText style={styles.preferenceName}>Phương thức thanh toán</ThemedText>
        <ThemedText style={styles.preferenceValue}>Tiền mặt</ThemedText><AppIcon name="chevron" size={18} />
      </Pressable>
    </View>
    <View nativeID="ymo-booking-summary" style={styles.summary}>
      <View nativeID="ymo-booking-total-row" style={styles.totalRow}>
        <View style={styles.totalCaption}><ThemedText style={styles.totalLabel}>Tạm tính</ThemedText><AppIcon name="info" size={16} color="#42638A" /></View>
        <ThemedText testID="booking-total" accessibilityLiveRegion="polite" style={[styles.total, { color: theme.primary }]}>{quote?formatFare(quote.amount):loading?'Đang tính…':'—'}</ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={styles.note}>{quote?(guidance.kind==='ready'&&guidance.minimumBillableDistanceMeters===2000?'Giá dự kiến theo loại xe và quãng đường (tối thiểu 2 km), chưa gồm ưu đãi. Báo giá có hiệu lực tối đa 30 phút.':'Giá dự kiến theo quãng đường và loại xe, chưa gồm ưu đãi. Báo giá có hiệu lực tối đa 30 phút.'):expired?'Báo giá đã hết hạn. Vui lòng tính lại.':loading?'Đang lấy báo giá từ hệ thống.':guidance.kind==='ready'?'Chưa có báo giá cho loại xe này. Vui lòng thử lại.':routeFailureMessage(guidance)}</ThemedText>
      {!!error&&<ThemedText accessibilityLiveRegion="polite" themeColor="textSecondary">{error}</ThemedText>}
      {hasMissingFare&&<Pressable accessibilityRole="button" disabled={busy||uncertain} onPress={retryFares} style={{minHeight:44,justifyContent:'center',alignSelf:'flex-start'}}><ThemedText type="linkPrimary">Tính lại giá</ThemedText></Pressable>}
      <Pressable nativeID="ymo-booking-submit" accessibilityRole="button" disabled={disabled} accessibilityState={{disabled}} onPress={() => uncertain ? onConfirm(null) : setDialog('booking')}
        style={({ pressed }) => [styles.book, { opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }]}>
        <AppIcon name="car" color="#FFFFFF" size={24} /><ThemedText style={styles.bookText}>{busy?'Đang xử lý…':uncertain?'Thử lại yêu cầu':'Đặt xe ngay'}</ThemedText><AppIcon name="forward" color="#FFFFFF" size={23} />
      </Pressable>
    </View>
    <BookingLoginModal visible={dialog === 'booking' && !authenticated} onClose={() => setDialog(null)}
      onLogin={() => {setDialog(null); onLogin();}} />
    <BookingConfirmModal visible={dialog === 'booking' && authenticated} journey={journey} selected={selected} guidance={guidance}
      quote={quote ?? null} disabled={disabled} busy={busy} onClose={() => setDialog(null)} onPayment={() => setDialog('payment')}
      onConfirm={() => {if (disabled || !quote || Date.parse(quote.expiresAt) <= Date.now()) return; setDialog(null); onConfirm(quote);}} />
    <DetailModal visible={dialog === 'offers' || dialog === 'payment'} title={dialogTitle} onClose={() => setDialog(null)}>
      {dialog === 'offers' ? <>
        <AppIcon name="ticket" size={44} color="#E88700" />
        <ThemedText style={styles.dialogHeading}>Ưu đãi đang được cập nhật</ThemedText>
        <ThemedText themeColor="textSecondary">Ưu đãi chưa được áp dụng trong giai đoạn DEV.</ThemedText>
      </> : <>
        <View style={[styles.payment, { borderColor: theme.primary, backgroundColor: theme.backgroundSelected }]}>
          <AppIcon name="cash" color={theme.primary} size={28} /><ThemedText style={styles.paymentName}>Tiền mặt</ThemedText><AppIcon name="check" color={theme.primary} />
        </View>
        <View aria-disabled style={[styles.payment, { borderColor: theme.border }]}>
          <AppIcon name="wallet" color={theme.textSecondary} size={28} /><ThemedText style={styles.paymentName}>Ví YMo</ThemedText><ThemedText type="small" themeColor="textSecondary">Sắp ra mắt</ThemedText>
        </View>
        <ThemedText themeColor="textSecondary">Giai đoạn DEV chỉ hỗ trợ ghi nhận tiền mặt; chưa thu tiền.</ThemedText>
      </>}
      <Pressable accessibilityRole="button" onPress={() => setDialog(null)} style={[styles.done, { backgroundColor: theme.primary }]}>
        <ThemedText style={{ color: theme.onPrimary, fontWeight: '700' }}>Đã hiểu</ThemedText>
      </Pressable>
    </DetailModal>
  </View>;
}
const styles = StyleSheet.create({
  panel: { flex: 1, minWidth: 0, borderRadius: 22, borderWidth: 1, borderColor: '#E1EAF7', padding: 16, gap: 12, boxShadow: '0 8px 24px #2266AA0A' },
  headingRow: {flexDirection:'row',alignItems:'center',gap:9},headingIcon:{width:34,height:34,borderRadius:12,backgroundColor:'#E9F3FF',alignItems:'center',justifyContent:'center'},
  heading: {fontSize:20,fontWeight:'800',lineHeight:28,letterSpacing:-0.5},
  preferences: {marginTop:2,gap:8},
  preference: {borderWidth:1,borderColor:'#E1EAF7',backgroundColor:'#FCFDFF',borderRadius:13,minHeight:44,flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:10,paddingVertical:8,boxShadow:'0 2px 6px #14244106'},
  preferenceName: {flex:1,minWidth:0,fontSize:12,fontWeight:'700',lineHeight:18},preferenceValue:{fontSize:11,lineHeight:17},
  summary: {marginTop:'auto',paddingTop:2,gap:10},
  totalRow: {flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:12,padding:14,backgroundColor:'#E4F1FF',borderRadius:14},
  totalCaption:{flexDirection:'row',alignItems:'center',gap:7},totalLabel:{fontSize:14,fontWeight:'600'},
  total: {fontSize:25,lineHeight:32,fontWeight:'800'},note:{fontSize:10,lineHeight:16,color:'#62768E'},
  book: {minHeight:52,backgroundColor:'#0065F5',borderRadius:14,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:12,marginTop:2},
  bookText: {color:'#FFFFFF',fontSize:18,fontWeight:'700'},dialogHeading:{fontSize:23,fontWeight:'700',lineHeight:32},
  payment: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, padding: 14, borderWidth: 1, borderRadius: 16 }, paymentName: { flex: 1, fontWeight: '600' },
  done: { minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
