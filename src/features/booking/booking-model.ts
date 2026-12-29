import { selectionMatches, type PlaceSelection } from '../places/places-model.ts';
import type { MapRoute } from '../maps/map-model.ts';

/** Service IDs shared with the customer quote contract. Prices come from the server. */
export const VehicleOptions = [
  { id: 'motorbike', name: 'Xe máy', icon: 'bike', detail: '1 người' },
  { id: 'car4', name: 'Ô tô 4 chỗ', icon: 'car', detail: 'Tối đa 4 người' },
  { id: 'car7', name: 'Ô tô 7 chỗ', icon: 'car', detail: 'Tối đa 7 người' },
] as const;
export type VehicleId = typeof VehicleOptions[number]['id'];
export type JourneyDraft = {
  scheduledPickupAt?: string;
  pickup: string; destination: string; vehicleId: VehicleId; isExample: boolean;
  pickupDetail?: string; destinationDetail?: string;
  pickupPlace?: PlaceSelection; destinationPlace?: PlaceSelection;
};
export const ExampleJourney: JourneyDraft = {
  pickup: 'Trường Sĩ quan Lục quân 2', destination: 'Ga Biên Hòa', vehicleId: 'motorbike', isExample: true,
  pickupDetail: 'Đường Nguyễn Văn Trỗi, TP. Biên Hòa', destinationDetail: 'Phường Quyết Thắng, TP. Biên Hòa',
};
export const formatFare = (amount: number) => new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
export function validateJourney(pickup: string, destination: string, pickupPlace?: PlaceSelection, destinationPlace?: PlaceSelection) {
  if (!pickup.trim()) return { field: 'pickup', message: 'Vui lòng nhập điểm đón.' } as const;
  if (!destination.trim()) return { field: 'destination', message: 'Vui lòng nhập điểm đến.' } as const;
  if (pickup.length > 200 || destination.length > 200) return { field: 'destination', message: 'Địa chỉ không được vượt quá 200 ký tự.' } as const;
  const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi');
  const bothSelected = selectionMatches(pickup, pickupPlace) && selectionMatches(destination, destinationPlace);
  // Provider labels (especially GPS) can be identical for different positions.
  // Conversely, different labels must never allow a journey to the exact same coordinate.
  const same = bothSelected ? pickupPlace.latitude === destinationPlace.latitude && pickupPlace.longitude === destinationPlace.longitude :
    normalize(pickup) === normalize(destination);
  if (same) return { field: 'destination', message: 'Điểm đến cần khác điểm đón.' } as const;
  return null;
}

/** Text edits invalidate old coordinates; example addresses never imply a location. */
export function journeyMapPoints(journey: JourneyDraft | null) {
  return {
    pickupPoint: journey && !journey.isExample && selectionMatches(journey.pickup, journey.pickupPlace) ? journey.pickupPlace : undefined,
    destinationPoint: journey && !journey.isExample && selectionMatches(journey.destination, journey.destinationPlace) ? journey.destinationPlace : undefined,
  };
}

/** Selected coordinates take priority; Google can resolve manually entered addresses. */
export function journeyMapRoute(journey: JourneyDraft | null): MapRoute | undefined {
  if (!journey || journey.isExample || !journey.pickup.trim() || !journey.destination.trim()) return undefined;
  const { pickupPoint, destinationPoint } = journeyMapPoints(journey);
  return { origin: pickupPoint ?? journey.pickup.trim(), destination: destinationPoint ?? journey.destination.trim() };
}

/** Embed resolves search-selected POIs by exact Google Place ID, not nearby
 * reverse-geocoded street labels. GPS/map selections keep exact coordinates. */
export function journeyEmbedMapRoute(journey: JourneyDraft | null): MapRoute | undefined {
  const route = journeyMapRoute(journey);
  if (!route) return undefined;
  const { pickupPoint, destinationPoint } = journeyMapPoints(journey);
  const endpoint = (place: PlaceSelection | undefined, fallback: MapRoute['origin']) =>
    place?.source === 'search' && place.placeId ? `place_id:${place.placeId}` : fallback;
  return { origin: endpoint(pickupPoint, route.origin), destination: endpoint(destinationPoint, route.destination) };
}
