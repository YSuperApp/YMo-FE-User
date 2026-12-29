import { useState } from 'react';
import { router, useIsFocused } from 'expo-router';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLayoutMode } from '@/hooks/use-layout-mode';
import { useTheme } from '@/hooks/use-theme';
import { AppRoutes } from '@/navigation/routes';
import { FeedbackState } from '@/components/brand/feedback-state';
import { useBooking } from './booking-provider';
import { BookingMap } from './booking-map';
import { BookingOptions } from './booking-options';
import { EditJourneyModal } from './edit-journey-modal';
import { JourneyCard } from './journey-card';
import {BookingBanner} from './booking-banner';
import { useSession } from '@/features/session/session-provider';
import { useCustomerBooking } from '@/features/trips/use-customer-booking';
import { ActiveTripCard } from '@/features/trips/active-trip-card';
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
  const { wide, compact } = useLayoutMode();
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
  const editingDisabled = booking.busy || booking.uncertain;
  function editJourney() {if (!editingDisabled) setEditing(true);}
  return <SafeAreaView edges={wide ? [] : ['top', 'left', 'right']} style={{ flex: 1, backgroundColor: theme.surface }}>
    <ScrollView showsVerticalScrollIndicator={false} nativeID="ymo-booking-page" role="main" style={{ flex: 1, backgroundColor: '#EDF4FF' }}
      contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 40 : 24 }} keyboardShouldPersistTaps="handled">
      <BookingBanner onBack={goBack} />
      {authenticated&&booking.trip?<ActiveTripCard trip={booking.trip} busy={booking.busy} error={booking.error} onCancel={()=>void booking.cancel().then(guidance.retry)} onRefresh={()=>void booking.refresh()} onRetry={()=>{booking.retry();guidance.retry();}}/>
        :authenticated&&!booking.ready?<FeedbackState kind={booking.busy?'loading':'error'} title={booking.busy?'Đang kiểm tra chuyến':'Chưa kiểm tra được chuyến'} description={booking.error||'Vui lòng chờ trong giây lát.'} actionLabel="Kiểm tra lại" onAction={()=>void booking.refresh()}/>
        : !hydrated ? <FeedbackState kind="loading" title="Đang tải hành trình" description="Vui lòng chờ trong giây lát." />
        : !journey ? <FeedbackState kind="empty" title="Chưa có hành trình" description="Vui lòng chọn điểm đón và điểm đến để xem đường đi."
          actionLabel="Chọn điểm đón và điểm đến" onAction={() => router.replace(AppRoutes.home.href)} />
        : <View nativeID="ymo-booking-workspace" style={[styles.workspace, { flexDirection: wide ? 'row' : 'column',
        marginTop: wide ? -76 : -40, paddingHorizontal: compact ? 0 : wide ? 16 : 12, gap: 14 }]}>
        <View nativeID="ymo-booking-journey" style={[styles.journey, { backgroundColor: theme.surface, borderColor: '#E1EAF7' }]}>
          <BookingMap compact={!wide} guidance={guidance.state} retry={guidance.retry} mode={guidance.mode} />
          <View nativeID="ymo-booking-addresses" style={{ marginTop: 12 }}>
            <JourneyCard journey={journey} pickupGps={pickupGps} destinationGps={destinationGps} compact={!wide} onEdit={editJourney} disabled={editingDisabled} />
          </View>
        </View>
        <BookingOptions journey={journey} authenticated={authenticated} busy={booking.busy} blocked={authenticated&&!booking.ready} uncertain={booking.uncertain} error={booking.error|| (booking.cancelled?'Đã hủy chuyến thành công.':'')} onConfirm={(quote,pickup)=>void booking.submit(journey,quote,pickup)} onScheduleChange={value=>setDraft({...journey,scheduledPickupAt:value??undefined})} onLogin={()=>router.push(AppRoutes.account.href)} guidance={guidance.state} fares={guidance.fares} routes={guidance.routes} retryFares={guidance.retryFares} selected={journey.vehicleId} compact={!wide} onSelect={vehicleId => setDraft({ ...journey, vehicleId })} />
      </View>}
    </ScrollView>
    {editing && journey && !booking.trip && !booking.busy && !booking.uncertain && <EditJourneyModal visible journey={journey} onSave={setDraft} onClose={() => setEditing(false)} />}
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  workspace: { width: '100%', maxWidth: 1120, alignSelf: 'center', alignItems: 'stretch' },
  journey: { flex: 1.18, minWidth: 0, padding: 14, borderRadius: 22, borderWidth: 1, boxShadow: '0 8px 24px #2266AA0A' },
});
