import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons/static';
import type { ComponentProps } from 'react';
import { useTheme } from '@/hooks/use-theme';

const names = {
  home: 'home-outline', services: 'view-grid-outline', map: 'map-outline',
  location: 'navigation-variant-outline', arrow: 'arrow-top-right', bike: 'moped-outline',
  car: 'car-outline', shield: 'shield-check', alert: 'alert-circle-outline',
  pin: 'map-marker', target: 'crosshairs-gps', swap: 'swap-vertical', forward: 'arrow-right',
  close: 'close', back: 'arrow-left', chevron: 'chevron-right', plus: 'plus', minus: 'minus',
  cash: 'cash-multiple', bell: 'bell-outline', person: 'account-circle-outline',
  calendar: 'calendar-month-outline', wallet: 'wallet-outline', history: 'map-marker-outline',
  bolt: 'lightning-bolt', coins: 'database', support: 'headset',
  percent: 'percent', ticket: 'ticket-percent-outline', check: 'check-circle', star: 'star', starOutline: 'star-outline',
  clock: 'clock-outline', road: 'road-variant', info: 'information-outline', login: 'login', search: 'magnify', refresh: 'refresh',
  cancel: 'close-circle', document: 'file-document-outline', receipt: 'receipt-text-outline',
  trash: 'trash-can-outline', bag: 'package-variant-closed', more: 'dots-horizontal',
  attachment: 'paperclip', upload: 'image-plus', send: 'send', complaint: 'message-alert',
} satisfies Record<string, ComponentProps<typeof MaterialDesignIcons>['name']>;

export type AppIconName = keyof typeof names;
export function AppIcon({ name, size = 22, color, filled = false, outline = false }: {
  name: AppIconName; size?: number; color?: string; filled?: boolean; outline?: boolean;
}) {
  const theme = useTheme();
  const outlineGlyph = name === 'shield' ? 'shield-check-outline' : name === 'bolt' ? 'lightning-bolt-outline'
    : name === 'coins' ? 'database-outline' : names[name];
  const glyph = filled && name === 'home' ? 'home' : filled && name === 'person' ? 'account' : outline ? outlineGlyph : names[name];
  return <MaterialDesignIcons name={glyph} size={size} color={color ?? theme.text}
    accessible={false} style={{ lineHeight: size, width: size, height: size, textAlign: 'center' }} />;
}
