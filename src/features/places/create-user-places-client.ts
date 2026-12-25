import { Platform } from 'react-native';
import { createAppApiClient } from '@/services/api';
import { createPlacesClient } from './places-client';
import { createWebReverseGeocoder } from './web-reverse-geocoding';

/** Web DEV may opt into the same-origin Vercel geocoder. Native and existing
 * deployments keep the BE reverse endpoint. Search/details never change. */
export function createUserPlacesClient() {
  const reverse = Platform.OS === 'web' && process.env.EXPO_PUBLIC_GOOGLE_GEOCODING_PROVIDER === 'demo-v4'
    ? createWebReverseGeocoder() : undefined;
  return createPlacesClient(createAppApiClient,reverse);
}
