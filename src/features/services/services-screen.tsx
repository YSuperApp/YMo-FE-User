import { Platform, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { AppRoutes } from '@/navigation/routes';
import { Radius, Spacing, TypeSize } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLayoutMode } from '@/hooks/use-layout-mode';
import { ThemedText } from '@/components/themed-text';
import { AppIcon } from '@/components/brand/app-icon';
import { PageShell } from '@/components/brand/page-shell';

const services = [
  { name: 'Xe máy', icon: 'bike', detail: 'Gọn nhẹ cho những hành trình một mình.', note: 'Linh hoạt mỗi ngày' },
  { name: 'Ô tô 4 chỗ', icon: 'car', detail: 'Không gian riêng cho những chuyến đi hằng ngày.', note: 'Thoải mái di chuyển' },
  { name: 'Ô tô 7 chỗ', icon: 'car', detail: 'Thêm không gian cho nhóm và hành lý.', note: 'Cùng nhau lên đường' },
] as const;
const artwork = [require('@/assets/booking/bike.png'),require('@/assets/booking/car4.png'),require('@/assets/booking/car7.png')];
export function ServicesScreen() {
  const theme = useTheme();
  const { wide, compact } = useLayoutMode();
  return <PageShell>
    <View style={styles.intro}>
      <ThemedText nativeID="ymo-page-heading" accessibilityRole="header" aria-level={1} style={[styles.heading, { fontSize: compact ? TypeSize.headline : TypeSize.display }]}>Mỗi hành trình, một lựa chọn.</ThemedText>
      <ThemedText themeColor="textSecondary" style={styles.description}>{Platform.OS === 'web' ? 'Tìm hiểu các lựa chọn phương tiện trước khi bắt đầu hành trình.' : 'Tìm hiểu các dịch vụ YMo. Dịch vụ hiện chưa nhận đặt xe.'}</ThemedText>
    </View>
    <View nativeID="ymo-services-content" style={[styles.content, wide && styles.wide]}>
      <View nativeID="ymo-service-list" style={[styles.list, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {services.map((service, index) => <View key={service.name} style={[styles.service, index > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}>
          <View testID="ymo-service-art" style={[styles.icon, { backgroundColor: theme.backgroundElement }]}>
            {Platform.OS === 'web' ? <Image source={artwork[index]} style={{width:'100%',height:'100%'}} contentFit="contain"/> : <AppIcon name={service.icon} color={theme.primary} size={30}/>}
          </View>
          <View style={styles.copy}>
            <ThemedText type="small" themeColor="primary">{service.note}</ThemedText>
            <ThemedText accessibilityRole="header" aria-level={2} style={styles.serviceTitle}>{service.name}</ThemedText>
            <ThemedText themeColor="textSecondary">{service.detail}</ThemedText>
          </View>
        </View>)}
      </View>
      <View nativeID="ymo-services-aside" style={[styles.aside, wide && styles.asideWide, { backgroundColor: theme.backgroundSelected }]}>
        <AppIcon name="map" color={theme.primary} size={32} />
        <ThemedText accessibilityRole="header" aria-level={2} style={styles.serviceTitle}>Chọn cách đi phù hợp</ThemedText>
        <ThemedText themeColor="textSecondary">Tên dịch vụ 4 chỗ và 7 chỗ thể hiện số chỗ danh nghĩa của phương tiện.</ThemedText>
        <View style={[styles.note, { borderTopColor: theme.border }]}><ThemedText type="small" themeColor="textSecondary">{Platform.OS === 'web' ? 'Xem giá và các lựa chọn khả dụng sau khi nhập hành trình.' : 'Việc đặt chuyến và lựa chọn điểm đến sẽ mở khi dịch vụ khả dụng.'}</ThemedText></View>
        {Platform.OS === 'web' && <Link href={AppRoutes.home.href} nativeID="ymo-service-cta" style={{fontWeight:'700',color:theme.primary,paddingVertical:12}}>Bắt đầu đặt xe</Link>}
      </View>
    </View>
  </PageShell>;
}
const styles = StyleSheet.create({
  intro: { gap: Spacing.compact }, heading: { fontWeight: '700', letterSpacing: -1.2, lineHeight: 54 }, description: { maxWidth: 560 },
  content: { gap: Spacing.four }, wide: { flexDirection: 'row', alignItems: 'flex-start' },
  list: { flex: 1, borderWidth: 1, borderRadius: Radius.panel, paddingHorizontal: Spacing.four },
  service: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three, paddingVertical: Spacing.five },
  icon: { width: 64, height: 64, borderRadius: Radius.control, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: Spacing.two }, serviceTitle: { fontSize: TypeSize.title, fontWeight: '700', lineHeight: 32 },
  aside: { padding: Spacing.five, borderRadius: Radius.panel, gap: Spacing.three }, asideWide: { width: 320 },
  note: { borderTopWidth: 1, paddingTop: Spacing.four, marginTop: Spacing.two },
});
