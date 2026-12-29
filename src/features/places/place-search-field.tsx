import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type ComponentRef, type Ref } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { useAnchoredOverlay } from '@/components/brand/anchored-overlay';
import { TextField } from '@/components/brand/text-field';
import { ThemedText } from '@/components/themed-text';
import { AppIcon } from '@/components/brand/app-icon';
import { useTheme } from '@/hooks/use-theme';
import { createAppApiClient } from '@/services/api';
import { useMapLocation } from '@/features/maps/use-map-location';
import type { MapPoint } from '@/features/maps/map-model';
import { createPlacesClient } from './places-client';
import { usePlaceSearch } from './use-place-search';
import { currentLocationSelection, selectionMatches, type PlaceSelection, type PlaceSuggestion } from './places-model';
import { PlaceMapPicker } from './place-map-picker';
import { PlaceSearchPopup } from './place-search-popup';

export type PlaceMapPickerHandle = { open: () => void };
type Props = Omit<ComponentProps<typeof TextField>, 'trailing'> & {
  onPlaceSelected: (place: PlaceSelection) => void;
  selectedPlace?: PlaceSelection;
  mapPickerRef?: Ref<PlaceMapPickerHandle>;
  showLocationAction?: boolean;
  showMapAction?: boolean;
};
export function PlaceSearchField({ onPlaceSelected, selectedPlace, mapPickerRef, showLocationAction = true, showMapAction = true, onChangeText, value, label, onFocus, onBlur, ...props }: Props) {
  const theme = useTheme();
  const overlay = useAnchoredOverlay();
  const anchor = useRef<ComponentRef<typeof View>>(null);
  const [client] = useState(() => createPlacesClient(createAppApiClient));
  const [sessionToken, setSessionToken] = useState(() => randomUUID());
  const [focused, setFocused] = useState(false), [mapOpen, setMapOpen] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [coordinateFallback, setCoordinateFallback] = useState<MapPoint | null>(null);
  const [gpsCandidate, setGpsCandidate] = useState<MapPoint | null>(null);
  const gpsGeneration = useRef(-1);
  const generation = useRef(0), mounted = useRef(false), request = useRef<AbortController | null>(null);
  const choosing = useRef(false);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const search = usePlaceSearch(client, value, sessionToken, focused && !busy && !mapOpen);
  const generatedId = useId();
  // Explicit input identities keep SSR relationships stable across router trees.
  const listId = 'place-options-' + (props.nativeID ?? generatedId).replace(/:/g, '');
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; request.current?.abort(); clearTimeout(blurTimer.current); }; }, []);
  function change(text: string) {
    overlay.claim(listId);
    generation.current++; choosing.current = false; request.current?.abort(); setError(''); setBusy(false); setActiveIndex(0); setCoordinateFallback(null); setFocused(true);
    onChangeText(text);
  }
  function accept(place: PlaceSelection) {
    onChangeText(place.label); onPlaceSelected(place); setFocused(false); setError(''); setCoordinateFallback(null); setGpsCandidate(null); setSessionToken(randomUUID());
  }
  function openMap() {
    overlay.claim(listId);
    generation.current++; choosing.current = false; request.current?.abort(); clearTimeout(blurTimer.current);
    setBusy(false); setFocused(false); setError(''); setCoordinateFallback(null); setGpsCandidate(null); setMapOpen(true);
  }
  useImperativeHandle(mapPickerRef, () => ({ open: openMap }));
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
  async function chooseMapCoordinate(point: MapPoint) {
    const epoch = ++generation.current; request.current?.abort(); const controller = new AbortController(); request.current = controller;
    setMapOpen(false); setFocused(false); setBusy(true); setError(''); setCoordinateFallback(null);
    try {
      const place = await client.reverse(point, controller.signal);
      if (!mounted.current || epoch !== generation.current) return;
      if (place) accept({ ...place, ...point, label: place.address.slice(0, 200), source: 'map' });
      else { setError('Chưa tìm được tên địa chỉ cho vị trí này.'); setCoordinateFallback(point); }
    } catch { if (mounted.current && epoch === generation.current) { setError('Đã lấy tọa độ nhưng chưa tra được tên địa chỉ.'); setCoordinateFallback(point); } }
    finally { if (mounted.current && epoch === generation.current) setBusy(false); }
  }
  // GPS has already provided a valid coordinate. Selecting it must not depend on Places/Geocoding.
  const gps = useMapLocation(point => {
    if (mounted.current && gpsGeneration.current === generation.current) {
      accept(currentLocationSelection(point));
    }
  }, '', point => {
    if (mounted.current && gpsGeneration.current === generation.current) {
      setGpsCandidate(point); setFocused(false); setMapOpen(true);
    }
  });
  const suggestions = search.suggestions;
  const safeIndex = Math.max(0, Math.min(activeIndex, suggestions.length - 1));
  const popupStatus = mapOpen ? 'idle' : busy || gps.locating ? 'loading' : focused ? search.status : 'idle';
  useLayoutEffect(() => {
    if (popupStatus === 'idle') overlay.hide(listId);
    else overlay.show({ id: listId, anchor, render: maxHeight => <PlaceSearchPopup
      id={listId} label={'Gợi ý ' + label.toLocaleLowerCase('vi')} status={popupStatus}
      suggestions={suggestions} activeIndex={safeIndex} loadingLabel={gps.locating ? 'Đang lấy vị trí…' : 'Đang tìm địa điểm…'}
      maxHeight={maxHeight} onChoose={item => { void choose(item); }} /> });
  });
  useEffect(() => () => overlay.hide(listId), [overlay, listId]);
  return <View style={{ gap: 6 }}>
    <View ref={anchor} collapsable={false} onLayout={overlay.refresh}><TextField {...props} label={label} value={value} onChangeText={change}
      role="combobox" aria-expanded={focused && suggestions.length > 0} aria-controls={listId}
      aria-activedescendant={suggestions.length && focused ? listId + '-' + safeIndex : undefined}
      onFocus={event => { clearTimeout(blurTimer.current); overlay.claim(listId); setFocused(true); onFocus?.(event); }}
      onBlur={event => { blurTimer.current = setTimeout(() => setFocused(false), 160); onBlur?.(event); }}
      onKeyPress={event => {
        if (event.nativeEvent.key === 'ArrowDown') { setActiveIndex(index => Math.min(index + 1, suggestions.length - 1)); event.preventDefault(); }
        if (event.nativeEvent.key === 'ArrowUp') { setActiveIndex(index => Math.max(0, index - 1)); event.preventDefault(); }
        if (event.nativeEvent.key === 'Escape') setFocused(false);
        if (Platform.OS === 'web' && event.nativeEvent.key === 'Enter' && focused && suggestions[safeIndex]) { event.preventDefault(); void choose(suggestions[safeIndex]); }
      }}
      onSubmitEditing={event => { if (focused && suggestions[safeIndex]) void choose(suggestions[safeIndex]); else props.onSubmitEditing?.(event); }}
      trailing={showLocationAction && <Pressable accessibilityRole="button" accessibilityLabel={'Dùng vị trí hiện tại cho ' + label.toLocaleLowerCase('vi')}
        disabled={gps.locating || busy} accessibilityState={{ disabled: gps.locating || busy }}
        onPress={() => { overlay.claim(listId); gpsGeneration.current = ++generation.current; request.current?.abort(); setFocused(false); setError(''); setCoordinateFallback(null); setGpsCandidate(null); void gps.locate(); }}
        style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><AppIcon name="target" size={22} /></Pressable>} /></View>
    {!!error && <ThemedText type="small" accessibilityLiveRegion="polite" style={{ color: theme.danger }}>{error}</ThemedText>}
    {!busy && !error && !!gps.message && <ThemedText type="small" accessibilityLiveRegion="polite">{gps.message}</ThemedText>}
    {coordinateFallback && <Pressable accessibilityRole="button" onPress={() => accept({ ...coordinateFallback,
      placeId: null, address: null, label: label + ' trên bản đồ', source: 'map' })}
      style={{ padding: 10, minHeight: 44, justifyContent: 'center' }}><ThemedText type="linkPrimary">Dùng tọa độ vị trí đã chọn</ThemedText></Pressable>}
    {showMapAction && !mapPickerRef && <Pressable accessibilityRole="button" onPress={openMap} style={{ minHeight: 44, justifyContent: 'center' }}><ThemedText type="linkPrimary">Chọn {label.toLocaleLowerCase('vi')} trên bản đồ</ThemedText></Pressable>}
    {mapOpen && <PlaceMapPicker title={gpsCandidate ? 'Xác nhận vị trí hiện tại' : 'Chọn ' + label.toLocaleLowerCase('vi')}
      initialPoint={gpsCandidate ?? (selectionMatches(value, selectedPlace) ? selectedPlace : undefined)}
      onClose={() => {setMapOpen(false); setGpsCandidate(null);}} onPick={point => { void chooseMapCoordinate(point); }} />}
  </View>;
}
