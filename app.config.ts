import type { ConfigContext, ExpoConfig } from 'expo/config';

// app.json remains the base configuration; native SDK keys never go in extra.
export default ({ config }: ConfigContext): ExpoConfig => {
  const { name, slug } = config;
  if (!name || !slug) throw new Error('app.json must define expo.name and expo.slug.');
  const androidKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY?.trim();
  const iosKey = process.env.GOOGLE_MAPS_IOS_API_KEY?.trim();
  const mapsOptions = {
    ...(androidKey ? { androidGoogleMapsApiKey: androidKey } : {}),
    ...(iosKey ? { iosGoogleMapsApiKey: iosKey } : {}),
  };

  return {
    ...config,
    name,
    slug,
    plugins: [
      ...(config.plugins ?? []),
      ['expo-location', {
        locationWhenInUsePermission: 'YMo dùng vị trí khi bạn yêu cầu để xem bản đồ và chọn điểm đón.',
        locationAlwaysPermission: false,
        locationAlwaysAndWhenInUsePermission: false,
        isAndroidBackgroundLocationEnabled: false,
        isAndroidForegroundServiceEnabled: false,
      }],
      ...(androidKey || iosKey ? [['react-native-maps', mapsOptions] as [string, typeof mapsOptions]] : []),
    ],
  };
};
