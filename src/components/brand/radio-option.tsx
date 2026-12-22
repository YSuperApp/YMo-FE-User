import { Pressable } from 'react-native';
import type { RadioOptionProps } from './radio-option.types';

export function RadioOption({ checked, onSelect, ...props }: RadioOptionProps) {
  return <Pressable {...props} accessibilityRole="radio" aria-checked={checked} onPress={onSelect} />;
}
