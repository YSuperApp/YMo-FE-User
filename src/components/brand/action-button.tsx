import { useState } from 'react';
import { Pressable, StyleSheet, type PressableProps } from 'react-native';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';
import { AppIcon, type AppIconName } from './app-icon';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  label: string; variant?: 'primary' | 'secondary'; icon?: AppIconName; busy?: boolean;
};
export function ActionButton({ label, variant = 'primary', icon, busy = false, disabled, ...props }: Props) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const unavailable = disabled || busy;
  const foreground = unavailable ? theme.onDisabled : variant === 'primary' ? theme.onPrimary : theme.primary;
  return (
    <Pressable {...props} disabled={unavailable} accessibilityRole={props.accessibilityRole ?? 'button'}
      accessibilityState={{ ...props.accessibilityState, disabled: !!unavailable, busy }} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={({ pressed }) => [styles.button, {
        backgroundColor: unavailable ? theme.disabled : variant === 'primary' ? theme.primary : theme.backgroundElement,
        borderColor: focused ? theme.primary : 'transparent', opacity: pressed ? 0.85 : 1,
      }]}>
      <ThemedText style={{ color: foreground, fontWeight: '700' }}>{busy ? 'Đang tải…' : label}</ThemedText>
      {icon && <AppIcon name={icon} color={foreground} size={20} />}
    </Pressable>
  );
}
const styles = StyleSheet.create({
  button: { minHeight: 48, borderWidth: 2, borderRadius: Radius.control, paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two, flexDirection: 'row', gap: Spacing.two, alignItems: 'center', justifyContent: 'center' },
});
