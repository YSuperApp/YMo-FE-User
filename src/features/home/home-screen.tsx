import { useRef, useState, type ComponentRef } from 'react';
import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { BottomTabInset, MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLayoutMode } from '@/hooks/use-layout-mode';
import { ThemedText } from '@/components/themed-text';
import { AppIcon, type AppIconName } from '@/components/brand/app-icon';
import { DetailModal } from '@/components/brand/detail-modal';
import { AppRoutes } from '@/navigation/routes';

const vehicles = [
  { name: 'Xe máy', icon: 'bike', detail: '1 người' },
  { name: 'Ô tô 4 chỗ', icon: 'car', detail: 'Tối đa 4 người' },
  { name: 'Ô tô 7 chỗ', icon: 'car', detail: 'Tối đa 7 người' },
] as const;
const benefits: { title: string; detail: string; icon: AppIconName; color: string }[] = [
  { title: 'An toàn', detail: 'Tài xế được xác thực, chuyến đi được giám sát', icon: 'shield', color: '#0065F5' },
  { title: 'Tiết kiệm', detail: 'Giá cước rõ ràng, nhiều ưu đãi hấp dẫn', icon: 'coins', color: '#E88700' },
  { title: 'Nhanh chóng', detail: 'Kết nối tài xế gần nhất, đón bạn trong vài phút', icon: 'bolt', color: '#0065F5' },
  { title: 'Hỗ trợ 24/7', detail: 'Luôn sẵn sàng đồng hành cùng bạn', icon: 'support', color: '#0065F5' },
];
const promotions = [
  { title: 'Ưu đãi cho chuyến đi đầu tiên', badge: 'Giảm đến 50%', detail: 'Dành cho người dùng mới' },
  { title: 'Di chuyển an tâm mỗi ngày', badge: 'YMo đồng hành', detail: 'Chọn hành trình phù hợp với bạn' },
  { title: 'Đi một mình hay cùng cả nhóm?', badge: 'Luôn có lựa chọn', detail: 'Xe máy, ô tô 4 chỗ và 7 chỗ' },
];

export function HomeScreen() {
  const theme = useTheme();
  const { compact, wide } = useLayoutMode();
  const [vehicle, setVehicle] = useState(0);
  const [pickup, setPickup] = useState('');
  const [destination, setDestination] = useState('');
  const [message, setMessage] = useState('');
  const [confirmation, setConfirmation] = useState(false);
  const [promotion, setPromotion] = useState(0);
  const [offer, setOffer] = useState(false);
  const pickupRef = useRef<ComponentRef<typeof TextInput>>(null);
  const destinationRef = useRef<ComponentRef<typeof TextInput>>(null);
  const currentPromotion = promotions[promotion];

  function reviewBooking() {
    if (!pickup.trim()) {
      setMessage('Vui lòng nhập điểm đón.'); pickupRef.current?.focus(); return;
    }
    if (!destination.trim()) {
      setMessage('Vui lòng nhập điểm đến.'); destinationRef.current?.focus(); return;
    }
    if (pickup.trim().toLocaleLowerCase('vi') === destination.trim().toLocaleLowerCase('vi')) {
      setMessage('Điểm đến cần khác điểm đón.'); destinationRef.current?.focus(); return;
    }
    setMessage(''); setConfirmation(true);
  }
  return <ScrollView nativeID="ymo-home" role="main" style={{ flex: 1, backgroundColor: theme.background }}
    contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? (wide ? 48 : 112) : BottomTabInset + 32 }}
    keyboardShouldPersistTaps="handled">
    <View nativeID="ymo-home-hero" style={[styles.hero, { height: compact ? 214 : 440 }]}>
      <Image source={require('@/assets/brand/ymo-city-hero.jpg')} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="right center" />
      <View style={[styles.heroCurve, styles.heroCurveAccent, compact && styles.heroCurveCompact]} />
      <View style={[styles.heroCurve, compact && styles.heroCurveCompact]} />
      <View nativeID="ymo-hero-copy" style={[styles.heroInner, { paddingHorizontal: compact ? 24 : 64, paddingTop: compact ? 28 : 48 }]}>
        <ThemedText nativeID="ymo-home-heading" accessibilityRole="header" aria-level={1}
          style={[styles.heroTitle, { fontSize: compact ? 25 : 42, lineHeight: compact ? 34 : 50 }]}>
          {'Đặt xe nhanh chóng\nDi chuyển an toàn\nMọi lúc, mọi nơi'}
        </ThemedText>
        <View nativeID="ymo-hero-benefits" style={[styles.heroBenefits, compact && styles.hidden]}>
          {([{ icon: 'bolt', label: 'Đặt xe tức thì' }, { icon: 'shield', label: 'An toàn, tin cậy' },
            { icon: 'percent', label: 'Chi phí minh bạch' }] as const).map(item => <View key={item.label} style={styles.heroBenefit}>
            <View style={styles.heroBenefitIcon}><AppIcon name={item.icon} color="#FFFFFF" size={22} /></View>
            <ThemedText style={styles.white}>{item.label}</ThemedText>
          </View>)}
        </View>
      </View>
    </View>

    <View style={[styles.body, { paddingHorizontal: compact ? 14 : 32 }]}>
      <View nativeID="ymo-home-booking" style={[styles.booking, compact && styles.bookingCompact,
        { backgroundColor: theme.surface, marginTop: compact ? -34 : -128 }]}>
        <View accessibilityRole="radiogroup" accessibilityLabel="Loại xe" style={styles.vehicleTabs}>
          {vehicles.map((item, index) => <Pressable key={item.name} accessibilityRole="radio"
            aria-checked={vehicle === index} onPress={() => setVehicle(index)}
            style={({ pressed }) => [styles.vehicleTab, { minHeight: compact ? 49 : 58,
              backgroundColor: vehicle === index ? '#0055EB' : theme.backgroundElement, opacity: pressed ? 0.8 : 1 }]}>
            <AppIcon name={item.icon} color={vehicle === index ? '#FFFFFF' : theme.text} size={compact ? 24 : 30} />
            <ThemedText style={{ flexShrink: 1, fontSize: compact ? 13 : 18, fontWeight: '700', color: vehicle === index ? '#FFFFFF' : theme.text }}>{item.name}</ThemedText>
          </Pressable>)}
        </View>
        <View style={styles.journey}>
          <View style={styles.timeline} accessible={false}>
            <AppIcon name="pin" size={29} color="#0070FF" />
            <View style={[styles.timelineLine, { backgroundColor: theme.border }]} />
            <AppIcon name="pin" size={29} color="#FF9400" />
          </View>
          <View style={styles.fields}>
            <View style={[styles.field, { borderColor: theme.border, backgroundColor: theme.background }]}>
              <View style={styles.fieldCopy}>
                <ThemedText type="small" style={styles.fieldLabel}>Điểm đón</ThemedText>
                <TextInput ref={pickupRef} accessibilityLabel="Điểm đón" placeholder={compact ? 'Vị trí hiện tại của bạn' : 'Nhập điểm đón'}
                  placeholderTextColor={theme.textSecondary} value={pickup} onChangeText={value => { setPickup(value); setMessage(''); }}
                  maxLength={200} returnKeyType="next" onSubmitEditing={() => destinationRef.current?.focus()}
                  style={[styles.input, { color: theme.text }]} />
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Nhập vị trí đón" onPress={() => {
                setMessage('Bạn có thể nhập địa chỉ đón. Định vị tự động chưa khả dụng.'); pickupRef.current?.focus();
              }} style={styles.locationButton}><AppIcon name="target" size={23} /></Pressable>
            </View>
            <View style={[styles.field, { borderColor: theme.border, backgroundColor: theme.background }]}>
              <View style={styles.fieldCopy}>
                <ThemedText type="small" style={styles.fieldLabel}>Điểm đến</ThemedText>
                <TextInput ref={destinationRef} accessibilityLabel="Điểm đến" placeholder="Bạn muốn đi đâu?"
                  placeholderTextColor={theme.textSecondary} value={destination} onChangeText={value => { setDestination(value); setMessage(''); }}
                  maxLength={200} returnKeyType="done" onSubmitEditing={reviewBooking} style={[styles.input, { color: theme.text }]} />
              </View>
            </View>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Đổi điểm đón và điểm đến" onPress={() => {
            setPickup(destination); setDestination(pickup); setMessage('');
          }} style={[styles.swap, { backgroundColor: theme.backgroundElement }]}><AppIcon name="swap" size={22} /></Pressable>
        </View>
        {!!message && <ThemedText accessibilityLiveRegion="polite" type="small" style={{ color: theme.danger }}>{message}</ThemedText>}
        <Pressable accessibilityRole="button" onPress={reviewBooking} style={({ pressed }) => [styles.bookButton, { opacity: pressed ? 0.85 : 1 }]}>
          <AppIcon name="car" size={30} color="#FFFFFF" />
          <ThemedText style={styles.bookLabel}>Đặt xe ngay</ThemedText>
          <AppIcon name="forward" size={27} color="#FFFFFF" />
        </Pressable>
      </View>

      <View nativeID="ymo-promotions" style={[styles.promotionSection, { marginTop: compact ? 28 : 60 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={currentPromotion.title + '. Xem thông tin'}
          onPress={() => setOffer(true)} style={[styles.promotion, { height: compact ? 142 : 178 }]}>
          <Image source={require('@/assets/brand/ymo-promotion.jpg')} style={[StyleSheet.absoluteFill, compact ? { top: 24 } : { left: '45%' }]} contentFit="cover" contentPosition="right center" />
          <View style={[styles.promotionCopy, { padding: compact ? 18 : 32 }]}>
            <ThemedText accessibilityRole="header" aria-level={2} style={[styles.promotionTitle, { fontSize: compact ? 19 : 29, lineHeight: compact ? 26 : 38 }]}>{currentPromotion.title}</ThemedText>
            <View style={styles.promotionBottom}>
              <View style={[styles.promotionBadge, { paddingHorizontal: compact ? 14 : 24 }]}>
                <ThemedText style={[styles.promotionBadgeText, { fontSize: compact ? 18 : 26 }]}>{currentPromotion.badge}</ThemedText>
              </View>
              {!compact && <ThemedText style={styles.promotionDetail}>{currentPromotion.detail}</ThemedText>}
            </View>
          </View>
        </Pressable>
        <View accessibilityRole="radiogroup" accessibilityLabel="Banner nổi bật" style={styles.dots}>
          {promotions.map((item, index) => <Pressable key={item.title} accessibilityRole="radio" accessibilityLabel={item.title}
            aria-checked={promotion === index} onPress={() => setPromotion(index)} style={styles.dotTarget}>
            <View style={[styles.dot, { backgroundColor: promotion === index ? '#0065F5' : '#C4D7EF' }]} />
          </Pressable>)}
        </View>
      </View>

      <View nativeID="ymo-home-benefits" style={[styles.benefitsSection, compact && styles.hidden]}>
        <ThemedText accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Vì sao chọn YMo?</ThemedText>
        <View style={styles.benefits}>
          {benefits.map(item => <View key={item.title} style={[styles.benefit, { minWidth: wide ? 210 : 280, backgroundColor: theme.surface, borderColor: theme.border }]}>
            <AppIcon name={item.icon} size={42} color={item.color} />
            <View style={styles.benefitCopy}><ThemedText style={styles.benefitTitle}>{item.title}</ThemedText>
              <ThemedText type="small">{item.detail}</ThemedText></View>
          </View>)}
        </View>
      </View>
      <Link href={AppRoutes.services.href} accessibilityRole="link" style={[styles.servicesLink, { color: theme.textSecondary }]}>Khám phá dịch vụ YMo →</Link>
    </View>

    <DetailModal visible={confirmation} title="Xác nhận đặt xe" onClose={() => setConfirmation(false)}>
      <View style={[styles.routeSummary, { borderColor: theme.border }]}>
        <View style={styles.summaryRow}><AppIcon name="pin" color="#0070FF" /><View style={styles.summaryCopy}>
          <ThemedText type="small" themeColor="textSecondary">Điểm đón</ThemedText><ThemedText style={styles.bold}>{pickup.trim()}</ThemedText>
        </View></View>
        <View style={styles.summaryRow}><AppIcon name="pin" color="#FF9400" /><View style={styles.summaryCopy}>
          <ThemedText type="small" themeColor="textSecondary">Điểm đến</ThemedText><ThemedText style={styles.bold}>{destination.trim()}</ThemedText>
        </View></View>
      </View>
      <ThemedText style={styles.modalHeading}>Chọn loại xe</ThemedText>
      {vehicles.map((item, index) => <Pressable key={item.name} accessibilityRole="radio" aria-checked={vehicle === index}
        onPress={() => setVehicle(index)} style={[styles.vehicleOption, { backgroundColor: vehicle === index ? theme.backgroundSelected : theme.surface,
          borderColor: vehicle === index ? theme.primary : theme.border }]}>
        <AppIcon name={item.icon} size={34} color={theme.primary} />
        <View style={styles.summaryCopy}><ThemedText style={styles.bold}>{item.name}</ThemedText><ThemedText type="small">{item.detail}</ThemedText></View>
        {vehicle === index && <AppIcon name="check" color={theme.primary} />}
      </Pressable>)}
      <ThemedText accessibilityLiveRegion="polite" themeColor="textSecondary">Dịch vụ đặt xe hiện chưa khả dụng. Giá cước và phương thức thanh toán sẽ hiển thị khi dịch vụ sẵn sàng.</ThemedText>
      <Pressable disabled accessibilityRole="button" aria-disabled
        style={[styles.bookButton, { backgroundColor: theme.disabled }]}><ThemedText style={[styles.bookLabel, { color: theme.onDisabled }]}>Đặt xe</ThemedText></Pressable>
    </DetailModal>
    <DetailModal visible={offer} title={currentPromotion.title} onClose={() => setOffer(false)}>
      <AppIcon name="ticket" size={44} color="#E88700" />
      <ThemedText>Thông tin và điều kiện áp dụng ưu đãi sẽ được cập nhật khi dịch vụ đặt xe ra mắt.</ThemedText>
    </DetailModal>
  </ScrollView>;
}
const styles = StyleSheet.create({
  hidden: { display: 'none' },
  hero: { overflow: 'hidden', backgroundColor: '#0A85F5' },
  heroInner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  heroCurve: { position: 'absolute', width: '76%', height: 880, left: -90, top: -490, borderBottomRightRadius: 900, backgroundColor: '#0059E5' },
  heroCurveAccent: { width: '79%', left: -70, top: -460, backgroundColor: '#009CFA' },
  heroCurveCompact: { width: '134%', height: 500, left: -115, top: -265 },
  heroTitle: { color: '#FFFFFF', fontWeight: '800', letterSpacing: -0.7 },
  heroBenefits: { flexDirection: 'row', flexWrap: 'wrap', gap: 28, marginTop: 28 },
  heroBenefit: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroBenefitIcon: { width: 36, height: 36, borderRadius: 20, backgroundColor: '#FFFFFF38', alignItems: 'center', justifyContent: 'center' },
  white: { color: '#FFFFFF', fontSize: 14 },
  body: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  booking: { width: '100%', maxWidth: 850, alignSelf: 'center', borderRadius: 28, padding: 28, gap: 20, boxShadow: '0px 5px 18px rgba(18, 55, 111, 0.12)' },
  bookingCompact: { padding: 14, gap: 16, borderRadius: 24 },
  vehicleTabs: { flexDirection: 'row', gap: 10 },
  vehicleTab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 4, borderRadius: 40, boxShadow: '0px 3px 7px rgba(18, 55, 111, 0.06)' },
  journey: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  timeline: { width: 30, alignItems: 'center', paddingVertical: 6 },
  timelineLine: { width: 2, height: 34, marginVertical: 4 },
  fields: { flex: 1, gap: 12 },
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 60, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 5 },
  fieldCopy: { flex: 1, minWidth: 0 }, fieldLabel: { fontSize: 12, lineHeight: 17, fontWeight: '600' },
  input: { fontSize: 15, padding: 0, minHeight: 26, width: '100%' },
  locationButton: { width: 38, height: 44, alignItems: 'center', justifyContent: 'center' },
  swap: { width: 36, height: 40, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  bookButton: { minHeight: 58, borderRadius: 17, backgroundColor: '#0055EB', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 16 },
  bookLabel: { color: '#FFFFFF', fontSize: 21, fontWeight: '700' },
  promotionSection: { gap: 0 },
  promotion: { borderRadius: 26, overflow: 'hidden', backgroundColor: '#DDEFFF' },
  promotionCopy: { flex: 1, justifyContent: 'center', alignItems: 'flex-start', gap: 10 },
  promotionTitle: { color: '#092388', fontWeight: '800', letterSpacing: -0.7 },
  promotionBottom: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  promotionBadge: { backgroundColor: '#FF9400', paddingVertical: 8, borderRadius: 30 },
  promotionBadgeText: { color: '#FFFFFF', fontWeight: '800', lineHeight: 32 },
  promotionDetail: { color: '#092388', fontSize: 14, maxWidth: 200 },
  dots: { flexDirection: 'row', justifyContent: 'center' },
  dotTarget: { width: 24, height: 32, justifyContent: 'center', alignItems: 'center' }, dot: { width: 10, height: 10, borderRadius: 5 },
  benefitsSection: { marginTop: 42, gap: 20 }, sectionTitle: { fontSize: 28, lineHeight: 36, fontWeight: '800' },
  benefits: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  benefit: { flex: 1, minWidth: 210, minHeight: 124, borderWidth: 1, borderRadius: 24, padding: 20, flexDirection: 'row', alignItems: 'flex-start', gap: 14, boxShadow: '0px 3px 9px rgba(18, 55, 111, 0.05)' },
  benefitCopy: { flex: 1, gap: 4 }, benefitTitle: { fontSize: 19, fontWeight: '700' },
  servicesLink: { fontSize: 13, marginTop: 28, alignSelf: 'center', paddingVertical: 12 },
  routeSummary: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 20 },
  summaryRow: { flexDirection: 'row', gap: 12, alignItems: 'center' }, summaryCopy: { flex: 1, minWidth: 0 },
  bold: { fontWeight: '700' }, modalHeading: { fontSize: 22, fontWeight: '700' },
  vehicleOption: { borderWidth: 1.5, borderRadius: 16, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 20 },
});
