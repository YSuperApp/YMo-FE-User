import { useState } from 'react';
import { router } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppIcon } from '@/components/brand/app-icon';
import { ThemedText } from '@/components/themed-text';
import { useLayoutMode } from '@/hooks/use-layout-mode';
import { useTheme } from '@/hooks/use-theme';
import { AppRoutes } from '@/navigation/routes';
import { ExampleJourney } from './booking-model';
import { useBooking } from './booking-provider';
import { BookingMap } from './booking-map';
import { BookingOptions } from './booking-options';
import { EditJourneyModal } from './edit-journey-modal';
import { JourneyCard } from './journey-card';

export function BookingScreen() {
  const theme = useTheme();
  const { wide } = useLayoutMode();
  const { draft, setDraft } = useBooking();
  const [editing, setEditing] = useState(false);
  const journey = draft ?? ExampleJourney;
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
      <View nativeID="ymo-booking-workspace" style={[styles.workspace, { flexDirection: wide ? 'row' : 'column',
        marginTop: wide ? -80 : 0, paddingHorizontal: wide ? 32 : 0, gap: wide ? 16 : 0 }]}>
        <View nativeID="ymo-booking-journey" style={[styles.journey, { padding: wide ? 14 : 0, backgroundColor: wide ? theme.surface : 'transparent', borderColor: theme.border, borderWidth: wide ? 1 : 0 }]}>
          <BookingMap compact={!wide} />
          <View nativeID="ymo-booking-addresses" style={{ marginTop: wide ? 16 : -10, marginHorizontal: wide ? 4 : 12, marginBottom: wide ? 22 : 0 }}>
            <JourneyCard journey={journey} compact={!wide} onEdit={() => setEditing(true)} />
          </View>
        </View>
        <BookingOptions selected={journey.vehicleId} compact={!wide} onSelect={vehicleId => setDraft({ ...journey, vehicleId })} />
      </View>
      {journey.isExample && <ThemedText nativeID="ymo-booking-example" type="small" themeColor="textSecondary" style={styles.example}>
        Hành trình mẫu. Bạn có thể chỉnh sửa điểm đón và điểm đến.
      </ThemedText>}
    </ScrollView>
    {editing && <EditJourneyModal visible journey={journey} onSave={setDraft} onClose={() => setEditing(false)} />}
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  titlebar: { overflow: 'hidden' }, headingRow: { maxWidth: 1460, width: '100%', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 18, paddingTop: 10 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, heading: { fontWeight: '700', lineHeight: 44, flexShrink: 1, letterSpacing: -0.5 },
  wave: { position: 'absolute', backgroundColor: '#FFFFFF24', width: '115%', height: 220, top: 80, left: '20%', borderTopLeftRadius: 1000, transform: [{ rotate: '-8deg' }] },
  workspace: { width: '100%', maxWidth: 1460, alignSelf: 'center', alignItems: 'stretch' },
  journey: { flex: 1.2, minWidth: 0, borderRadius: 28, boxShadow: '0 3px 12px #14244109' },
  example: { textAlign: 'center', marginHorizontal: 20, marginTop: 18, fontSize: 12 },
});
