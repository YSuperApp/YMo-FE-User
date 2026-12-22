import { FontDisplay, useFonts, type FontFamilyDefinition } from 'expo-font';

const families: FontFamilyDefinition[] = [
  { fontFamily: 'Nunito Sans', fontDefinitions: [
    { path: require('@/assets/fonts/NunitoSans-Variable.ttf'), weight: '400 700', display: FontDisplay.SWAP },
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
