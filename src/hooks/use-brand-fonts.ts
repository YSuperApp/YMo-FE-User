import { FontDisplay, useFonts, type FontFamilyDefinition } from 'expo-font';

const families: FontFamilyDefinition[] = [
  { fontFamily: 'Be Vietnam Pro', fontDefinitions: [
    { path: require('@/assets/fonts/BeVietnamPro-Regular.ttf'), weight: '400', display: FontDisplay.SWAP },
    { path: require('@/assets/fonts/BeVietnamPro-Medium.ttf'), weight: '500', display: FontDisplay.SWAP },
    { path: require('@/assets/fonts/BeVietnamPro-SemiBold.ttf'), weight: '600', display: FontDisplay.SWAP },
    { path: require('@/assets/fonts/BeVietnamPro-Bold.ttf'), weight: '700', display: FontDisplay.SWAP },
    { path: require('@/assets/fonts/BeVietnamPro-ExtraBold.ttf'), weight: '800', display: FontDisplay.SWAP },
  ] },
  { fontFamily: 'MaterialDesignIcons', fontDefinitions: [
    { path: require('@react-native-vector-icons/material-design-icons/fonts/MaterialDesignIcons.ttf'), display: FontDisplay.BLOCK },
  ] },
];

/** Expo registers the same bundled faces during SSR and native startup. */
export function useBrandFonts() {
  const [loaded, error] = useFonts(families);
  return loaded || !!error;
}
