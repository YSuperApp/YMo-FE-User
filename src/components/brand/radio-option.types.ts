import type { PressableProps } from 'react-native';

export type RadioOptionProps = Omit<PressableProps, 'onPress' | 'aria-checked' | 'accessibilityRole'> & {
  checked: boolean;
  onSelect: () => void;
};
