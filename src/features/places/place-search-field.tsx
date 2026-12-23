import { useEffect, useId, useRef, useState, type ComponentProps, type PropsWithChildren } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { TextField } from '@/components/brand/text-field';
import { ThemedText } from '@/components/themed-text';
import { AppIcon } from '@/components/brand/app-icon';
import { useTheme } from '@/hooks/use-theme';
import { createAppApiClient } from '@/services/api';
import { MapSupportsPointSelection } from '@/features/maps/map-canvas';
import { useMapLocation } from '@/features/maps/use-map-location';
import type { MapPoint } from '@/features/maps/map-model';
import { createPlacesClient } from './places-client';
import { usePlaceSearch } from './use-place-search';
import type { PlaceSelection, PlaceSuggestion } from './places-model';
import { PlaceMapPicker } from './place-map-picker';

type Props = Omit<ComponentProps<typeof TextField>, 'trailing'> & {
  onPlaceSelected: (place: PlaceSelection) => void;
};
export function PlaceSearchField({ onPlaceSelected, onChangeText, value, label, onFocus, onBlur, ...props }: Props) {
  const theme = useTheme();
  const [client] = useState(() => createPlacesClient(createAppApiClient));
  const [sessionToken, setSessionToken] = useState(() => randomUUID());
  const [focused, setFocused] = useState(false), [mapOpen, setMapOpen] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [coordinateFallback, setCoordinateFallback] = useState<{ point: MapPoint; source: 'gps' | 'map' } | null>(null);
  const gpsGeneration = useRef(-1);
  const generation = useRef(0), mounted = useRef(false), request = useRef<AbortController | null>(null);
  const choosing = useRef(false);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const search = usePlaceSearch(client, value, sessionToken, focused && !busy);
  const listId = 'place-options-' + useId().replace(/:/g, '');
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; request.current?.abort(); clearTimeout(blurTimer.current); }; }, []);
  function change(text: string) {
    generation.current++; choosing.current = false; request.current?.abort(); setError(''); setBusy(false); setActiveIndex(0); setCoordinateFallback(null);
    onChangeText(text);
  }
  function accept(place: PlaceSelection) {
    onChangeText(place.label); onPlaceSelected(place); setFocused(false); setError(''); setCoordinateFallback(null); setSessionToken(randomUUID());
  }
  async function choose(item: PlaceSuggestion) {
    if (choosing.current) return;
    choosing.current = true;
    const epoch = ++generation.current; request.current?.abort(); const controller = new AbortController(); request.current = controller;
    setBusy(true); setError(''); setCoordinateFallback(null); setFocused(false);
    try {
      const place = await client.details(item.placeId, sessionToken, controller.signal);
      if (mounted.current && epoch === generation.current) accept({ ...place, label: item.label, source: 'search' });
    } catch { if (mounted.current && epoch === generation.current) setError('Chưa lấy được vị trí địa điểm. Vui lòng thử lại hoặc nhập địa chỉ.'); }
    finally { if (mounted.current && epoch === generation.current) { choosing.current = false; setBusy(false); } }
  }
  async function chooseCoordinate(point: MapPoint, source: 'gps' | 'map') {
    const epoch = ++generation.current; request.current?.abort(); const controller = new AbortController(); request.current = controller;
    setMapOpen(false); setFocused(false); setBusy(true); setError(''); setCoordinateFallback(null);
    try {
      const place = await client.reverse(point, controller.signal);
      if (!mounted.current || epoch !== generation.current) return;
      if (place) accept({ ...place, ...point, label: place.address.slice(0, 200), source });
      else { setError('Chưa tìm được tên địa chỉ cho vị trí này.'); setCoordinateFallback({ point, source }); }
    } catch { if (mounted.current && epoch === generation.current) { setError('Đã lấy tọa độ nhưng chưa tra được tên địa chỉ.'); setCoordinateFallback({ point, source }); } }
    finally { if (mounted.current && epoch === generation.current) setBusy(false); }
  }
  const gps = useMapLocation(point => { if (mounted.current && gpsGeneration.current === generation.current) void chooseCoordinate(point, 'gps'); }, 'Đã lấy được vị trí.');
  const suggestions = search.suggestions;
  const safeIndex = Math.max(0, Math.min(activeIndex, suggestions.length - 1));
  return <View style={{ gap: 6 }}>
    <TextField {...props} label={label} value={value} onChangeText={change}
      role="combobox" aria-expanded={focused && suggestions.length > 0} aria-controls={listId}
      aria-activedescendant={suggestions.length && focused ? listId + '-' + safeIndex : undefined}
      onFocus={event => { clearTimeout(blurTimer.current); setFocused(true); onFocus?.(event); }}
      onBlur={event => { blurTimer.current = setTimeout(() => setFocused(false), 160); onBlur?.(event); }}
      onKeyPress={event => {
        if (event.nativeEvent.key === 'ArrowDown') { setActiveIndex(index => Math.min(index + 1, suggestions.length - 1)); event.preventDefault(); }
        if (event.nativeEvent.key === 'ArrowUp') { setActiveIndex(index => Math.max(0, index - 1)); event.preventDefault(); }
        if (event.nativeEvent.key === 'Escape') setFocused(false);
        if (Platform.OS === 'web' && event.nativeEvent.key === 'Enter' && focused && suggestions[safeIndex]) { event.preventDefault(); void choose(suggestions[safeIndex]); }
      }}
      onSubmitEditing={event => { if (focused && suggestions[safeIndex]) void choose(suggestions[safeIndex]); else props.onSubmitEditing?.(event); }}
      trailing={<Pressable accessibilityRole="button" accessibilityLabel={'Dùng vị trí hiện tại cho ' + label.toLocaleLowerCase('vi')}
        disabled={gps.locating || busy} accessibilityState={{ disabled: gps.locating || busy }}
        onPress={() => { gpsGeneration.current = ++generation.current; request.current?.abort(); setFocused(false); setError(''); setCoordinateFallback(null); void gps.locate(); }}
        style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><AppIcon name="target" size={22} /></Pressable>} />
    {(busy || gps.locating || search.status === 'loading') && <ThemedText type="small" accessibilityLiveRegion="polite">{gps.locating ? 'Đang lấy vị trí…' : 'Đang tìm địa điểm…'}</ThemedText>}
    {(!!error || search.status === 'error') && <ThemedText type="small" accessibilityLiveRegion="polite" style={{ color: theme.danger }}>{error || 'Chưa kết nối được dịch vụ gợi ý. Bạn vẫn có thể nhập địa chỉ.'}</ThemedText>}
    {!busy && !error && !!gps.message && <ThemedText type="small" accessibilityLiveRegion="polite">{gps.message}</ThemedText>}
    {search.status === 'ready' && focused && !suggestions.length && <ThemedText type="small">Không tìm thấy địa điểm phù hợp. Bạn có thể nhập địa chỉ khác.</ThemedText>}
    {focused && suggestions.length > 0 && <View style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 12, backgroundColor: theme.surface }}>
      <PlaceOptions id={listId} label={'Gợi ý ' + label.toLocaleLowerCase('vi')}>
        {suggestions.map((item, index) => <Pressable key={item.placeId} nativeID={listId + '-' + index} role="option"
          accessibilityLabel={item.label} accessibilityState={{ selected: index === safeIndex }} onPress={() => { void choose(item); }}
          style={{ minHeight: 48, justifyContent: 'center', padding: 12, backgroundColor: index === safeIndex ? theme.background : theme.surface }}>
          <ThemedText type="small">{item.label}</ThemedText>
        </Pressable>)}
      </PlaceOptions>
      <View style={{ padding: 10, alignItems: 'flex-end' }}>{Platform.OS === 'web'
        ? <span translate="no" style={{ fontSize: 12, color: '#5E5E5E', fontWeight: 400 }}>Google Maps</span>
        : <ThemedText style={{ fontSize: 12, color: '#5E5E5E', fontWeight: '400' }}>Google Maps</ThemedText>}</View>
    </View>}
    {coordinateFallback && <Pressable accessibilityRole="button" onPress={() => accept({ ...coordinateFallback.point,
      placeId: null, address: null, label: coordinateFallback.source === 'gps' ? 'Vị trí hiện tại' : label + ' trên bản đồ', source: coordinateFallback.source })}
      style={{ padding: 10, minHeight: 44, justifyContent: 'center' }}><ThemedText type="linkPrimary">Dùng tọa độ vị trí đã chọn</ThemedText></Pressable>}
    {MapSupportsPointSelection && <Pressable accessibilityRole="button" onPress={() => setMapOpen(true)} style={{ minHeight: 44, justifyContent: 'center' }}><ThemedText type="linkPrimary">Chọn {label.toLocaleLowerCase('vi')} trên bản đồ</ThemedText></Pressable>}
    {mapOpen && <PlaceMapPicker title={'Chọn ' + label.toLocaleLowerCase('vi')} onClose={() => setMapOpen(false)} onPick={point => { void chooseCoordinate(point, 'map'); }} />}
  </View>;
}

function PlaceOptions({ id, label, children }: PropsWithChildren<{ id: string; label: string }>) {
  return Platform.OS === 'web'
    ? <div id={id} role="listbox" aria-label={label} style={{ maxHeight: 220, overflowY: 'auto' }}>{children}</div>
    : <ScrollView nativeID={id} accessibilityRole="list" accessibilityLabel={label} keyboardShouldPersistTaps="handled" nestedScrollEnabled style={{ maxHeight: 220 }}>{children}</ScrollView>;
}
