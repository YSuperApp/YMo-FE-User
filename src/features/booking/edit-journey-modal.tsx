import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { DetailModal } from '@/components/brand/detail-modal';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { validateJourney, type JourneyDraft } from './booking-model';

export function EditJourneyModal({ visible, journey, onClose, onSave }: {
  visible: boolean; journey: JourneyDraft; onClose: () => void; onSave: (journey: JourneyDraft) => void;
}) {
  const theme = useTheme();
  const [pickup, setPickup] = useState(journey.pickup), [destination, setDestination] = useState(journey.destination);
  const [message, setMessage] = useState('');
  const pickupRef = useRef<ComponentRef<typeof TextInput>>(null), destinationRef = useRef<ComponentRef<typeof TextInput>>(null);
  function save() {
    const error = validateJourney(pickup, destination);
    if (error) { setMessage(error.message); (error.field === 'pickup' ? pickupRef : destinationRef).current?.focus(); return; }
    onSave({ pickup: pickup.trim(), destination: destination.trim(), vehicleId: journey.vehicleId, isExample: false }); onClose();
  }
  const inputStyle = [styles.input, { color: theme.text, backgroundColor: theme.background, borderColor: theme.border }];
  return <DetailModal visible={visible} title="Chỉnh sửa hành trình" onClose={onClose}>
    <View style={styles.field}><ThemedText type="smallBold">Điểm đón</ThemedText>
      <TextInput ref={pickupRef} accessibilityLabel="Điểm đón mới" value={pickup} onChangeText={value => { setPickup(value); setMessage(''); }}
        maxLength={200} style={inputStyle} returnKeyType="next" onSubmitEditing={() => destinationRef.current?.focus()} />
    </View>
    <View style={styles.field}><ThemedText type="smallBold">Điểm đến</ThemedText>
      <TextInput ref={destinationRef} accessibilityLabel="Điểm đến mới" value={destination} onChangeText={value => { setDestination(value); setMessage(''); }}
        maxLength={200} style={inputStyle} returnKeyType="done" onSubmitEditing={save} />
    </View>
    {!!message && <ThemedText accessibilityLiveRegion="polite" style={{ color: theme.danger }}>{message}</ThemedText>}
    <Pressable accessibilityRole="button" onPress={save} style={[styles.save, { backgroundColor: theme.primary }]}>
      <ThemedText style={{ color: theme.onPrimary, fontWeight: '700' }}>Lưu hành trình</ThemedText>
    </Pressable>
  </DetailModal>;
}
const styles = StyleSheet.create({
  field: { gap: 8 }, input: { borderWidth: 1, borderRadius: 12, minHeight: 52, paddingHorizontal: 14, fontSize: 16 },
  save: { minHeight: 52, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
});
