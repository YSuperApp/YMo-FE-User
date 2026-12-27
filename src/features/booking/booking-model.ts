import { selectionMatches, type PlaceSelection } from '../places/places-model.ts';
import type { MapPoint } from '../maps/map-model.ts';

/** Service IDs shared with the customer quote contract. Prices come from the server. */
export const VehicleOptions = [
  { id: 'motorbike', name: 'Xe máy', icon: 'bike', detail: '1 người' },
  { id: 'car4', name: 'Ô tô 4 chỗ', icon: 'car', detail: 'Tối đa 4 người' },
  { id: 'car7', name: 'Ô tô 7 chỗ', icon: 'car', detail: 'Tối đa 7 người' },
] as const;
export type VehicleId = typeof VehicleOptions[number]['id'];
export type JourneyDraft = {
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

/** Free text is a search query, not a confirmed stop. A raw name can resolve
 * to different campuses/cities in Routes and Maps Embed. Preserve old drafts
 * for editing, but never request a fare or create a trip from ambiguous text. */
export function validateConfirmedJourney(pickup: string, destination: string, pickupPlace?: PlaceSelection, destinationPlace?: PlaceSelection) {
  const invalid = validateJourney(pickup, destination, pickupPlace, destinationPlace);
  if (invalid) return invalid;
  if (!selectionMatches(pickup, pickupPlace)) return {field:'pickup', message:'Vui lòng chọn điểm đón chính xác từ gợi ý hoặc dùng GPS / bản đồ.'} as const;
  if (!selectionMatches(destination, destinationPlace)) return {field:'destination', message:'Vui lòng chọn điểm đến chính xác từ gợi ý hoặc dùng GPS / bản đồ.'} as const;
  return null;
}

export type ConfirmedMapRoute = { origin: MapPoint; destination: MapPoint };
export function journeyMapRoute(journey: JourneyDraft | null): ConfirmedMapRoute | undefined {
  if (!journey || journey.isExample || validateConfirmedJourney(journey.pickup, journey.destination, journey.pickupPlace, journey.destinationPlace)) return undefined;
  const {pickupPoint,destinationPoint}=journeyMapPoints(journey);
  if (!pickupPoint || !destinationPoint) return undefined;
  const point = ({latitude,longitude}: MapPoint) => ({latitude,longitude});
  return {origin:point(pickupPoint),destination:point(destinationPoint)};
}

/** Embed and backend use the identical coordinate pair. The canonical address
 * remains visible in JourneyCard; the provider may choose nearby pin labels. */
export const journeyEmbedMapRoute = journeyMapRoute;
