import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useTheme } from '@/hooks/use-theme';

const names = {
  home: { ios: 'house', android: 'home', web: 'home' },
  services: { ios: 'square.grid.2x2', android: 'grid_view', web: 'grid_view' },
  map: { ios: 'map', android: 'map', web: 'map' },
  location: { ios: 'location', android: 'near_me', web: 'near_me' },
  arrow: { ios: 'arrow.up.right', android: 'north_east', web: 'north_east' },
  bike: { ios: 'bicycle', android: 'two_wheeler', web: 'two_wheeler' },
  car: { ios: 'car', android: 'directions_car', web: 'directions_car' },
  shield: { ios: 'checkmark.shield', android: 'verified_user', web: 'verified_user' },
  alert: { ios: 'exclamationmark.circle', android: 'error_outline', web: 'error_outline' },
} satisfies Record<string, SymbolViewProps['name']>;

export type AppIconName = keyof typeof names;
export function AppIcon({ name, size = 22, color }: { name: AppIconName; size?: number; color?: string }) {
  const theme = useTheme();
  return <SymbolView name={names[name]} size={size} tintColor={color ?? theme.text} accessible={false} />;
}
