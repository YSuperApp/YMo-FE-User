import { useState } from 'react';
import { router, useIsFocused } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppIcon } from '@/components/brand/app-icon';
import { ThemedText } from '@/components/themed-text';
import { useLayoutMode } from '@/hooks/use-layout-mode';
import { useTheme } from '@/hooks/use-theme';
import { AppRoutes } from '@/navigation/routes';
import { FeedbackState } from '@/components/brand/feedback-state';
import { useBooking } from './booking-provider';
import { BookingMap } from './booking-map';
import { BookingOptions } from './booking-options';
import { EditJourneyModal } from './edit-journey-modal';
import { JourneyCard } from './journey-card';
import { useSession } from '@/features/session/session-provider';
import { useCustomerBooking } from '@/features/trips/use-customer-booking';
import { ActiveTripCard } from '@/features/trips/active-trip-card';
import { TripReceiptCard } from '@/features/trips/trip-receipt-card';
import { useJourneyRoute } from '@/features/routes/use-journey-route';
import { journeyMapPoints } from './booking-model';
import { useGpsAddress } from './use-gps-address';

export function BookingScreen() {
  const {state}=useSession();
  const key=state.status==='active'?JSON.stringify([state.identity,state.expiresAt]):'guest';
  return <BookingContent key={key} authenticated={state.status==='active'} />;
}
function BookingContent({authenticated}:{authenticated:boolean}) {
  const theme = useTheme();
  const { wide } = useLayoutMode();
  const { draft, hydrated, setDraft } = useBooking();
  const [editing, setEditing] = useState(false);
  const journey = draft && !draft.isExample ? draft : null;
  const focused=useIsFocused();
  const booking=useCustomerBooking(focused&&authenticated);
  const guidance=useJourneyRoute(journey,focused&&(!authenticated||(booking.ready&&!booking.trip)));
  const stops=journeyMapPoints(journey);
  const faresSettled=focused&&guidance.state.kind!=='idle'&&Object.values(guidance.fares).every(fare=>fare.status!=='loading');
  const pickupGps=useGpsAddress(stops.pickupPoint,faresSettled);
  const destinationGps=useGpsAddress(stops.destinationPoint,faresSettled);
  function goBack() {
    if (router.canGoBack()) router.back(); else router.replace(AppRoutes.home.href);
  }
  return <SafeAreaView edges={wide ? [] : ['top', 'left', 'right']} style={{ flex: 1, backgroundColor: theme.surface }}>
    <ScrollView nativeID="ymo-booking-page" role="main" style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 40 : 24 }} keyboardShouldPersistTaps="handled">
      <View nativeID="ymo-booking-titlebar" style={[styles.titlebar, { backgroundColor: wide ? '#0077F5' : theme.surface, height: wide ? 190 : 64 }]}>
        {wide && <View style={styles.wave} />}
        <View nativeID="ymo-booking-heading-row" style={[styles.headingRow, { paddingHorizontal: wide ? 40 : 16 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={goBack} style={styles.back}>
            <AppIcon name="back" size={30} color={wide ? '#FFFFFF' : theme.text} />
          </Pressable>
          <ThemedText nativeID="ymo-booking-heading" accessibilityRole="header" aria-level={1}
            style={[styles.heading, { fontSize: wide ? 34 : 23, color: wide ? '#FFFFFF' : theme.text }]}>Xác nhận đặt xe</ThemedText>
        </View>
      </View>
      {authenticated&&booking.trip?<ActiveTripCard trip={booking.trip} busy={booking.busy} error={booking.error} onCancel={()=>void booking.cancel().then(guidance.retry)} onRefresh={()=>void booking.refresh()} onRetry={()=>{booking.retry();guidance.retry();}}/>
        :authenticated&&!booking.ready?<FeedbackState kind={booking.busy?'loading':'error'} title={booking.busy?'Đang kiểm tra chuyến':'Chưa kiểm tra được chuyến'} description={booking.error||'Vui lòng chờ trong giây lát.'} actionLabel="Kiểm tra lại" onAction={()=>void booking.refresh()}/>
        : !hydrated ? <FeedbackState kind="loading" title="Đang tải hành trình" description="Vui lòng chờ trong giây lát." />
        : !journey ? <FeedbackState kind="empty" title="Chưa có hành trình" description="Vui lòng chọn điểm đón và điểm đến để xem đường đi."
          actionLabel="Chọn điểm đón và điểm đến" onAction={() => router.replace(AppRoutes.home.href)} />
        : <View nativeID="ymo-booking-workspace" style={[styles.workspace, { flexDirection: wide ? 'row' : 'column',
        marginTop: wide ? -80 : 0, paddingHorizontal: wide ? 32 : 0, gap: wide ? 16 : 0 }]}>
        <View nativeID="ymo-booking-journey" style={[styles.journey, { padding: wide ? 14 : 0, backgroundColor: wide ? theme.surface : 'transparent', borderColor: theme.border, borderWidth: wide ? 1 : 0 }]}>
          <BookingMap compact={!wide} guidance={guidance.state} retry={guidance.retry} mode={guidance.mode} />
          <View nativeID="ymo-booking-addresses" style={{ marginTop: wide ? 16 : -10, marginHorizontal: wide ? 4 : 12, marginBottom: wide ? 22 : 0 }}>
            <JourneyCard journey={journey} pickupGps={pickupGps} destinationGps={destinationGps} compact={!wide} onEdit={() => {if(!booking.busy&&!booking.uncertain)setEditing(true);}} />
          </View>
        </View>
        <BookingOptions authenticated={authenticated} busy={booking.busy} blocked={authenticated&&!booking.ready} uncertain={booking.uncertain} error={booking.error|| (booking.cancelled?'Đã hủy chuyến thành công.':'')} onConfirm={quote=>void booking.submit(journey,quote)} onLogin={()=>router.push(AppRoutes.account.href)} guidance={guidance.state} fares={guidance.fares} retryFares={guidance.retryFares} selected={journey.vehicleId} compact={!wide} onSelect={vehicleId => setDraft({ ...journey, vehicleId })} />
      </View>}
      {authenticated&&booking.ready&&!booking.trip&&booking.recentTrip?.receipt&&<TripReceiptCard trip={booking.recentTrip}/>}
    </ScrollView>
    {editing && journey && !booking.trip && !booking.busy && !booking.uncertain && <EditJourneyModal visible journey={journey} onSave={setDraft} onClose={() => setEditing(false)} />}
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  titlebar: { overflow: 'hidden' }, headingRow: { maxWidth: 1460, width: '100%', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 18, paddingTop: 10 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, heading: { fontWeight: '700', lineHeight: 44, flexShrink: 1, letterSpacing: -0.5 },
  wave: { position: 'absolute', backgroundColor: '#FFFFFF24', width: '115%', height: 220, top: 80, left: '20%', borderTopLeftRadius: 1000, transform: [{ rotate: '-8deg' }] },
  workspace: { width: '100%', maxWidth: 1460, alignSelf: 'center', alignItems: 'stretch' },
  journey: { flex: 1.2, minWidth: 0, borderRadius: 28, boxShadow: '0 3px 12px #14244109' },
});
