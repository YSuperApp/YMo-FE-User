import type { KeyboardEvent } from 'react';
import { Pressable } from 'react-native';
import type { RadioOptionProps } from './radio-option.types';

export function RadioOption({ checked, onSelect, ...props }: RadioOptionProps) {
  const keyboardProps = { onKeyDown(rawEvent: Parameters<NonNullable<RadioOptionProps['onKeyDown']>>[0]) {
    // This web-only adapter receives DOM events from React Native Web.
    const event = rawEvent as unknown as KeyboardEvent<HTMLElement>;
    if (props.disabled) return;
    if (event.key === ' ') { event.preventDefault(); onSelect(); return; }
    if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const group = event.currentTarget.closest('[role="radiogroup"]');
    if (!group) return;
    event.preventDefault();
    const options = Array.from(group.querySelectorAll<HTMLElement>('[role="radio"]')).filter(option => option.getAttribute('aria-disabled') !== 'true');
    const index = options.indexOf(event.currentTarget);
    const step = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
    const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : (index + step + options.length) % options.length;
    options[nextIndex]?.focus();
    options[nextIndex]?.click();
  } };
  return <Pressable {...props} {...keyboardProps} accessibilityRole="radio" aria-checked={checked}
    tabIndex={checked ? 0 : -1} onPress={onSelect} />;
}
