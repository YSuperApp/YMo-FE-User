import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { AppIcon } from '@/components/brand/app-icon';
import { RadioOption } from '@/components/brand/radio-option';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatFare, VehicleOptions, type VehicleId } from './booking-model';

import type { VehicleFares } from '@/features/routes/route-state';

const images = {
  motorbike: require('@/assets/booking/bike.png'),
  car4: require('@/assets/booking/car4.png'),
  car7: require('@/assets/booking/car7.png'),
};
export function VehicleSelector({ selected, onSelect, compact, fares }: { selected: VehicleId; onSelect: (id: VehicleId) => void; compact: boolean; fares:VehicleFares }) {
  const theme = useTheme();
  return <View accessibilityRole="radiogroup" accessibilityLabel="Chọn loại xe và báo giá" style={[styles.list, compact && { gap: 8 }]}>
    {VehicleOptions.map(vehicle => {
      const active = selected === vehicle.id;
      const fare = fares[vehicle.id];
      const quote = fare.status === 'available' ? fare.quote : undefined;
      const price = quote ? formatFare(quote.amount) : fare.status === 'loading' ? 'Đang tính…' : fare.status === 'expired' ? 'Hết hạn' : 'Chưa có giá';
      return <RadioOption key={vehicle.id} checked={active}
        accessibilityLabel={vehicle.name + ', ' + vehicle.detail + ', ' + (quote ? 'giá dự kiến '+price : price)}
        onSelect={() => onSelect(vehicle.id)} style={({ pressed }) => [styles.option, { backgroundColor: active ? theme.backgroundSelected : theme.surface,
          borderColor: active ? theme.primary : theme.border, opacity: pressed ? 0.8 : 1, minHeight: compact ? 60 : 80, paddingHorizontal: compact ? 10 : 16, gap: compact ? 8 : 12, paddingVertical: compact ? 6 : 8 }]}>
        <Image source={images[vehicle.id]} contentFit="contain" style={{ width: compact ? 60 : 104, height: compact ? 44 : 58 }} />
        <View style={styles.copy}>
          <ThemedText style={[styles.name, { fontSize: compact ? 16 : 20 }]}>{vehicle.name}</ThemedText>
          <ThemedText style={{ fontSize: compact ? 12 : 15 }}>{vehicle.detail}</ThemedText>
        </View>
        <ThemedText style={[styles.fare, { color: active ? theme.primary : theme.text, fontSize: quote ? (compact ? 16 : 22) : 12 }]}>
          {price}
        </ThemedText>
        {active && <View style={[styles.checked, { backgroundColor: theme.surface }]}><AppIcon name="check" size={21} color={theme.primary} /></View>}
      </RadioOption>;
    })}
  </View>;
}
const styles = StyleSheet.create({
  list: { gap: 12 }, option: { borderWidth: 1.5, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  copy: { flex: 1, minWidth: 0 }, name: { fontWeight: '700', lineHeight: 26 }, fare: { fontWeight: '700', flexShrink: 0 },
  checked: { position: 'absolute', top: 5, right: 5, borderRadius: 12 },
});
