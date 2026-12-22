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
  pin: { ios: 'mappin.circle.fill', android: 'location_on', web: 'location_on' },
  target: { ios: 'location.viewfinder', android: 'my_location', web: 'my_location' },
  swap: { ios: 'arrow.up.arrow.down', android: 'swap_vert', web: 'swap_vert' },
  forward: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  back: { ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' },
  chevron: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  plus: { ios: 'plus', android: 'add', web: 'add' },
  minus: { ios: 'minus', android: 'remove', web: 'remove' },
  cash: { ios: 'banknote', android: 'payments', web: 'payments' },
  bell: { ios: 'bell', android: 'notifications', web: 'notifications' },
  person: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' },
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  wallet: { ios: 'wallet.bifold', android: 'account_balance_wallet', web: 'account_balance_wallet' },
  history: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  bolt: { ios: 'bolt.fill', android: 'bolt', web: 'bolt' },
  coins: { ios: 'banknote', android: 'savings', web: 'savings' },
  support: { ios: 'headphones', android: 'headset_mic', web: 'headset_mic' },
  percent: { ios: 'percent', android: 'percent', web: 'percent' },
  ticket: { ios: 'ticket', android: 'confirmation_number', web: 'confirmation_number' },
  check: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
} satisfies Record<string, SymbolViewProps['name']>;

export type AppIconName = keyof typeof names;
export function AppIcon({ name, size = 22, color }: { name: AppIconName; size?: number; color?: string }) {
  const theme = useTheme();
  return <SymbolView name={names[name]} size={size} tintColor={color ?? theme.text} accessible={false} />;
}
