import '@/global.css';

import { Platform } from 'react-native';

import { Colors } from './palette';
export { Colors } from './palette';

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'Nunito Sans',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'Nunito Sans',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'Nunito Sans',
    serif: 'serif',
    rounded: 'Nunito Sans',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  compact: 12,
  three: 16,
  four: 24,
  five: 32,
  section: 48,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 1240;

export const Radius = { control: 12, panel: 24, pill: 999 } as const;
export const TypeSize = { display: 44, headline: 32, title: 24, body: 16, small: 14, caption: 12 } as const;
export const Breakpoint = { tablet: 768, desktop: 1024 } as const;
