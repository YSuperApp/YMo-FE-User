import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput } from 'react-native';
import { PlaceSearchField } from '@/features/places/place-search-field';
import { selectionMatches, type PlaceSelection } from '@/features/places/places-model';
import { DetailModal } from '@/components/brand/detail-modal';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { validateJourney, type JourneyDraft } from './booking-model';

export function EditJourneyModal({ visible, journey, onClose, onSave }: {
  visible: boolean; journey: JourneyDraft; onClose: () => void; onSave: (journey: JourneyDraft) => void;
}) {
  const theme = useTheme();
  const [pickup, setPickup] = useState(journey.pickup), [destination, setDestination] = useState(journey.destination);
  const [pickupPlace, setPickupPlace] = useState<PlaceSelection | undefined>(journey.pickupPlace);
  const [destinationPlace, setDestinationPlace] = useState<PlaceSelection | undefined>(journey.destinationPlace);
  const [message, setMessage] = useState('');
  const pickupRef = useRef<ComponentRef<typeof TextInput>>(null), destinationRef = useRef<ComponentRef<typeof TextInput>>(null);
  function save() {
    const error = validateJourney(pickup, destination, pickupPlace, destinationPlace);
    if (error) { setMessage(error.message); (error.field === 'pickup' ? pickupRef : destinationRef).current?.focus(); return; }
    onSave({ pickup: pickup.trim(), destination: destination.trim(), vehicleId: journey.vehicleId, isExample: false,
      pickupPlace: selectionMatches(pickup, pickupPlace) ? pickupPlace : undefined,
      destinationPlace: selectionMatches(destination, destinationPlace) ? destinationPlace : undefined }); onClose();
  }
  return <DetailModal visible={visible} title="Chỉnh sửa hành trình" onClose={onClose}>
    <PlaceSearchField nativeID="ymo-edit-pickup" onPlaceSelected={setPickupPlace} selectedPlace={pickupPlace} inputRef={pickupRef} label="Điểm đón" accessibilityLabel="Điểm đón mới" value={pickup}
      onChangeText={value => { setPickup(value); setPickupPlace(undefined); setMessage(''); }} maxLength={200} returnKeyType="next"
      onSubmitEditing={() => destinationRef.current?.focus()} />
    <PlaceSearchField nativeID="ymo-edit-destination" onPlaceSelected={setDestinationPlace} selectedPlace={destinationPlace} inputRef={destinationRef} label="Điểm đến" accessibilityLabel="Điểm đến mới" value={destination}
      onChangeText={value => { setDestination(value); setDestinationPlace(undefined); setMessage(''); }} maxLength={200} returnKeyType="done"
      onSubmitEditing={save} />
    {!!message && <ThemedText accessibilityLiveRegion="polite" style={{ color: theme.danger }}>{message}</ThemedText>}
    <Pressable accessibilityRole="button" onPress={save} style={[styles.save, { backgroundColor: theme.primary }]}>
      <ThemedText style={{ color: theme.onPrimary, fontWeight: '700' }}>Lưu hành trình</ThemedText>
    </Pressable>
  </DetailModal>;
}
const styles = StyleSheet.create({
  save: { minHeight: 52, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
});
