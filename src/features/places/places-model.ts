import { isMapPoint, type MapPoint } from '../maps/map-model.ts';
export type PlaceSuggestion = { placeId: string; label: string };
export type PlaceLocation = MapPoint & { placeId: string; address: string };
export type PlaceSelection = MapPoint & { placeId: string | null; address: string | null; label: string; source: 'search' | 'gps' | 'map' };
export function decodeSuggestions(value: unknown): PlaceSuggestion[] {
  const list = value && typeof value === 'object' && 'suggestions' in value ? value.suggestions : null;
  if (!Array.isArray(list) || list.length > 10) throw new Error('INVALID_PLACES_RESPONSE');
  return list.map(item => {
    if (!item || typeof item.placeId !== 'string' || !item.placeId || item.placeId.length > 512 ||
      typeof item.label !== 'string' || !item.label.trim() || item.label.length > 1000) throw new Error('INVALID_PLACES_RESPONSE');
    return { placeId: item.placeId, label: item.label.slice(0, 200) };
  });
}
export function decodeLocation(value: unknown): PlaceLocation {
  if (!isMapPoint(value) || !('placeId' in value) || !('address' in value) ||
    typeof value.placeId !== 'string' || !value.placeId || value.placeId.length > 512 ||
    typeof value.address !== 'string' || !value.address.trim() || value.address.length > 1000) throw new Error('INVALID_PLACE_LOCATION');
  return { placeId: value.placeId, address: value.address, latitude: value.latitude, longitude: value.longitude };
}
export function decodeReverse(value: unknown): PlaceLocation | null {
  if (!value || typeof value !== 'object' || !('location' in value)) throw new Error('INVALID_PLACE_REVERSE');
  return value.location === null ? null : decodeLocation(value.location);
}
export function selectionMatches(text: string, place?: PlaceSelection): place is PlaceSelection {
  return !!place && isMapPoint(place) && place.label === text.trim();
}

/** Accept device coordinates immediately; a human-readable address is optional. */
export function currentLocationSelection(point: MapPoint): PlaceSelection {
  return { latitude: point.latitude, longitude: point.longitude,
    placeId: null, address: null, label: 'Vị trí hiện tại', source: 'gps' };
}
