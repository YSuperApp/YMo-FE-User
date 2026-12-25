import type { ApiClient, ApiRequest } from '../../services/api/client.ts';
import { decodeLocation, decodeReverse, decodeSuggestions, type PlaceLocation, type PlaceSuggestion } from './places-model.ts';
import type { MapPoint } from '../maps/map-model.ts';
export type PlacesClient = {
  search: (query: string, sessionToken: string, signal?: AbortSignal) => Promise<PlaceSuggestion[]>;
  details: (placeId: string, sessionToken: string, signal?: AbortSignal) => Promise<PlaceLocation>;
  reverse: (point: MapPoint, signal?: AbortSignal) => Promise<PlaceLocation | null>;
};
export function createPlacesClient(api: ApiClient | (() => ApiClient), reverseOverride?: PlacesClient['reverse']): PlacesClient {
  const request = async <T>(path: string, input: ApiRequest<T>): Promise<T> =>
    (typeof api === 'function' ? api() : api).request(path, input);
  return {
    search: (query, sessionToken, signal) => request('/api/customer/places/autocomplete', {
      method: 'POST', body: { query: query.trim(), sessionToken }, signal, decode: decodeSuggestions }),
    details: (placeId, sessionToken, signal) => request('/api/customer/places/details', {
      method: 'POST', body: { placeId, sessionToken }, signal, decode: decodeLocation }),
    reverse: reverseOverride ?? ((point, signal) => request('/api/customer/places/reverse', {
      method: 'POST', body: { latitude: point.latitude, longitude: point.longitude }, signal, decode: decodeReverse })),
  };
}
