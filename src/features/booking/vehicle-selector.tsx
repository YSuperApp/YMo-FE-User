import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { RadioOption } from '@/components/brand/radio-option';
import { ThemedText } from '@/components/themed-text';
import {AppIcon} from '@/components/brand/app-icon';
import {formatRouteDistance, formatRouteDuration, type RouteMode} from '@/features/routes/route-model';
import type {RouteState, VehicleFares} from '@/features/routes/route-state';
import { useTheme } from '@/hooks/use-theme';
import { formatFare, VehicleOptions, type VehicleId } from './booking-model';

const images = {
  motorbike: require('@/assets/booking/bike.png'),
  car4: require('@/assets/booking/car4.png'),
  car7: require('@/assets/booking/car7.png'),
};
export function VehicleSelector({ selected, onSelect, compact, fares, routes }: { selected: VehicleId; onSelect: (id: VehicleId) => void; compact: boolean; fares:VehicleFares; routes?: Partial<Record<RouteMode, RouteState>> }) {
  const theme = useTheme();
  return <View nativeID="ymo-booking-vehicles" accessibilityRole="radiogroup" accessibilityLabel="Chọn loại xe và báo giá" style={styles.list}>
    {VehicleOptions.map(vehicle => {
      const active = selected === vehicle.id;
      const fare = fares[vehicle.id];
      const route = routes?.[vehicle.id === 'motorbike' ? 'TWO_WHEELER' : 'DRIVE'];
      const quote = fare.status === 'available' ? fare.quote : undefined;
      const price = quote ? formatFare(quote.amount) : fare.status === 'loading' ? 'Đang tính…' : fare.status === 'expired' ? 'Hết hạn' : 'Chưa có giá';
      return <RadioOption key={vehicle.id} checked={active}
        accessibilityLabel={vehicle.name + ', ' + vehicle.detail + ', ' + (quote ? 'giá dự kiến '+price : price)}
        onSelect={() => onSelect(vehicle.id)} style={({ pressed }) => [styles.option, { backgroundColor: active ? theme.backgroundSelected : theme.surface,
          borderColor: active ? theme.primary : theme.border, opacity: pressed ? 0.8 : 1, minHeight: 62, paddingHorizontal: 10, gap: compact ? 8 : 10, paddingVertical: 6 }]}>
        <Image source={images[vehicle.id]} contentFit="contain" style={{ width: compact ? 56 : 72, height: 44 }} />
        <View style={styles.copy}>
          <ThemedText style={styles.name}>{vehicle.name}</ThemedText>
          <View style={styles.capacity}><AppIcon name="person" size={13} color="#527095" /><ThemedText style={styles.capacityText}>{vehicle.detail}</ThemedText></View>
        </View>
        <View style={styles.price}>
          <ThemedText style={[styles.fare, { color: active ? theme.primary : theme.text, fontSize: quote ? 17 : 12 }]}>{quote ? '≈ ' : ''}{price}</ThemedText>
          {route?.kind === 'ready' && <ThemedText style={styles.route}>{formatRouteDistance(route.route.distanceMeters)} · {formatRouteDuration(route.route.durationSeconds)}</ThemedText>}
        </View>
      </RadioOption>;
    })}
  </View>;
}
const styles = StyleSheet.create({
  list: { gap: 8 }, option: { borderWidth: 1.5, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  copy: { flex: 1, minWidth: 0 }, name: {fontSize: 15, fontWeight: '700', lineHeight: 22}, fare: {fontWeight: '800', flexShrink: 0},
  capacity: {flexDirection:'row', alignItems:'center',gap:3}, capacityText:{fontSize:11,lineHeight:17,color:'#456080'},
  price:{alignItems:'flex-end',gap:3},route:{fontSize:10,lineHeight:15,color:'#456080'},
});
