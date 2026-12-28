import { useCallback, useRef, useState, type ComponentRef } from 'react';

import { router, useFocusEffect } from 'expo-router';
import { Platform, Pressable, TextInput, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from '@/components/themed-text';
import { AppIcon } from '@/components/brand/app-icon';

import { PlaceSearchField, type PlaceMapPickerHandle } from '@/features/places/place-search-field';
import { selectionMatches, type PlaceSelection } from '@/features/places/places-model';

import { useBooking } from '@/features/booking/booking-provider';
import {
  validateJourney,
  VehicleOptions,
} from '@/features/booking/booking-model';
import { AppRoutes } from '@/navigation/routes';

import { styles } from './home.styles';
import { HomeVehicleSelector } from './home-vehicle-selector';
const vehicles = VehicleOptions;
export function HomeBookingCard({ compact }: { compact: boolean }) {
  const theme = useTheme();
  const [vehicle, setVehicle] = useState(0);
  const [pickup, setPickup] = useState('');
  const [destination, setDestination] = useState('');
  const [pickupPlace, setPickupPlace] = useState<PlaceSelection | undefined>();
  const [destinationPlace, setDestinationPlace] = useState<PlaceSelection | undefined>();
  const [message, setMessage] = useState('');
  const [messageKind, setMessageKind] = useState<'error' | 'info'>('error');
  const { draft, privateDraft, setDraft } = useBooking();
  // Returning from preview/edit or restoring the tab retains the confirmed journey, not a blank form.
  useFocusEffect(useCallback(() => {
    if (!draft || draft.isExample || privateDraft) return;
    setPickup(draft.pickup); setDestination(draft.destination);
    setPickupPlace(draft.pickupPlace); setDestinationPlace(draft.destinationPlace);
    setVehicle(Math.max(0, vehicles.findIndex(vehicle => vehicle.id === draft.vehicleId)));
    setMessage('');
  }, [draft, privateDraft]));
  const pickupRef = useRef<ComponentRef<typeof TextInput>>(null);
  const pickupMap = useRef<PlaceMapPickerHandle>(null);
  const destinationMap = useRef<PlaceMapPickerHandle>(null);
  const destinationRef = useRef<ComponentRef<typeof TextInput>>(null);

  function reviewBooking() {
    const error = validateJourney(pickup, destination, pickupPlace, destinationPlace);
    if (error) {
      setMessageKind('error');
      setMessage(error.message);
      (error.field === 'pickup' ? pickupRef : destinationRef).current?.focus();
      return;
    }
    setMessage('');
    setDraft({
      pickup: pickup.trim(),
      destination: destination.trim(),
      vehicleId: vehicles[vehicle].id,
      isExample: false,
      pickupPlace: selectionMatches(pickup, pickupPlace) ? pickupPlace : undefined,
      destinationPlace: selectionMatches(destination, destinationPlace) ? destinationPlace : undefined,
    });
    router.push(AppRoutes.booking.href);
  }
  return (
    <View
      nativeID="ymo-home-booking"
      style={[
        styles.booking,
        compact && styles.bookingCompact,
        { backgroundColor: theme.surface, marginTop: compact ? -38 : -80 },
      ]}
    >
      {Platform.OS === 'web' && <ThemedText nativeID="ymo-booking-form-heading" accessibilityRole="header" aria-level={2} style={{fontSize: 25, lineHeight: 34, fontWeight:'700'}}>Bạn muốn đi đâu?</ThemedText>}
      <HomeVehicleSelector
        vehicle={vehicle}
        setVehicle={setVehicle}
        compact={compact}
      />
      <View nativeID="ymo-home-journey" style={styles.journey}>
        <View style={styles.timeline}>
          <Pressable accessibilityRole="button" accessibilityLabel="Chọn điểm đón trên bản đồ" onPress={() => pickupMap.current?.open()}
            style={styles.mapPin}><AppIcon name="pin" size={29} color="#0070FF" /></Pressable>
          <View
            accessible={false} style={[styles.timelineLine, { backgroundColor: theme.border }]}
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Chọn điểm đến trên bản đồ" onPress={() => destinationMap.current?.open()}
            style={styles.mapPin}><AppIcon name="pin" size={29} color="#FF9400" /></Pressable>
        </View>
        <View style={styles.fields}>
          <PlaceSearchField
            onPlaceSelected={setPickupPlace}
            selectedPlace={pickupPlace}
            mapPickerRef={pickupMap}
            label="Điểm đón"
            inputRef={pickupRef}
            floatingLabel={false}
            placeholder={compact ? 'Vị trí hiện tại của bạn' : 'Nhập điểm đón'}
            value={pickup}
            onChangeText={(value) => {
              setPickup(value);
              setPickupPlace(undefined);
              setMessage('');
            }}
            maxLength={200}
            returnKeyType="next"
            onSubmitEditing={() => destinationRef.current?.focus()}

          />
          <PlaceSearchField
            onPlaceSelected={setDestinationPlace}
            selectedPlace={destinationPlace}
            mapPickerRef={destinationMap}
            label="Điểm đến"
            inputRef={destinationRef}
            floatingLabel={false}
            placeholder="Bạn muốn đi đâu?"
            value={destination}
            onChangeText={(value) => {
              setDestination(value);
              setDestinationPlace(undefined);
              setMessage('');
            }}
            maxLength={200}
            returnKeyType="done"
            onSubmitEditing={reviewBooking}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đổi điểm đón và điểm đến"
          onPress={() => {
            setPickup(destination);
            setDestination(pickup);
            setPickupPlace(destinationPlace);
            setDestinationPlace(pickupPlace);
            setMessage('');
          }}
          style={[styles.swap, { backgroundColor: theme.backgroundElement }]}
        >
          <AppIcon name="swap" size={22} />
        </Pressable>
      </View>
      {!!message && (
        <ThemedText
          accessibilityLiveRegion="polite"
          type="small"
          style={{
            color: messageKind === 'error' ? theme.danger : theme.textSecondary,
          }}
        >
          {message}
        </ThemedText>
      )}
      <Pressable
        accessibilityRole="button"
        onPress={reviewBooking}
        nativeID="ymo-home-submit"
        style={({ pressed }) => [
          styles.bookButton,
          { opacity: pressed ? 0.85 : 1 },
        ]}
      >
        <AppIcon name="car" size={30} color="#FFFFFF" />
        <ThemedText style={styles.bookLabel}>Đặt xe ngay</ThemedText>
        <AppIcon name="forward" size={27} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}
