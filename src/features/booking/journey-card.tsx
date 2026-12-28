import { Pressable, StyleSheet, View } from 'react-native';
import { AppIcon } from '@/components/brand/app-icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { journeyMapPoints, type JourneyDraft } from './booking-model';
import type { PlaceSelection } from '@/features/places/places-model';

type GpsAddress = { address:string|null; resolving:boolean };
function stopLabel(label:string, place:PlaceSelection|undefined, gps:GpsAddress|undefined) {
  if (place?.source!=='gps') return { label, detail:null };
  const address=gps?.address || place.address;
  return { label:address || label, detail:address ? 'Địa chỉ tham chiếu cho vị trí GPS đã chọn' :
    (gps?.resolving ? 'Đang tra tên địa chỉ GPS' : 'Chưa xác minh tên đường GPS') +
    ' · ' + place.latitude.toFixed(5) + ', ' + place.longitude.toFixed(5) };
}

export function JourneyCard({ journey, onEdit, disabled = false, pickupGps, destinationGps }: { journey: JourneyDraft; onEdit: () => void; compact: boolean; disabled?: boolean; pickupGps?: GpsAddress; destinationGps?: GpsAddress }) {
  const theme = useTheme();
  const {pickupPoint,destinationPoint}=journeyMapPoints(journey);
  const pickup=stopLabel(journey.pickup,pickupPoint,pickupGps);
  const destination=stopLabel(journey.destination,destinationPoint,destinationGps);
  return <Pressable nativeID="ymo-booking-address-card" accessibilityRole="button" accessibilityLabel="Chỉnh sửa điểm đón và điểm đến" disabled={disabled} onPress={onEdit}
    style={[styles.card, { backgroundColor: theme.surface, borderColor: '#E1EAF7' }]}>
    {[pickup, destination].map((stop, index) => <View key={index} style={[styles.row, index === 0 && styles.first]}>
      <View style={styles.marker}>{index === 0 ? <View style={styles.origin} /> : <AppIcon name="pin" size={20} color="#FF364D" />}</View>
      <View style={styles.address}>
        <ThemedText style={styles.label}>{index === 0 ? 'Điểm đón' : 'Điểm đến'}</ThemedText>
        <ThemedText style={styles.name}>{stop.label}</ThemedText>
        {!!stop.detail && <ThemedText type="small" themeColor="textSecondary">{stop.detail}</ThemedText>}
        {!!(index === 0 ? journey.pickupDetail : journey.destinationDetail) && <ThemedText type="small" themeColor="textSecondary">{index === 0 ? journey.pickupDetail : journey.destinationDetail}</ThemedText>}
      </View>
      <AppIcon name="chevron" size={20} color="#42638A" />
    </View>)}
  </Pressable>;
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 4, boxShadow: '0 2px 7px #14244108' },
  row: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8}, first: {borderBottomWidth: 1, borderBottomColor: '#E7EDF7'},
  marker: {width: 20, alignItems: 'center'}, address: {flex: 1, minWidth: 0, gap: 2},
  label: {fontSize: 10, lineHeight: 14, color: '#527095'}, name: {fontSize: 12, fontWeight: '700', lineHeight: 18},
  origin: {width: 13, height: 13, borderRadius: 7, backgroundColor: '#0084FF'},
});
