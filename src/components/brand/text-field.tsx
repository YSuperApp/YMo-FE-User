import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { Fonts } from '@/constants/theme';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

type Props = Omit<TextInputProps, 'style' | 'value' | 'onChangeText'> & {
  label: string; value: string; onChangeText: (value: string) => void;
  inputRef?: Ref<ComponentRef<typeof TextInput>>; trailing?: ReactNode; floatingLabel?: boolean; borderless?: boolean;
};
export function TextField({ label, value, onChangeText, inputRef, trailing, floatingLabel = true, borderless = false,
  placeholder, onFocus, onBlur, ...props }: Props) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const showLabel = floatingLabel || !!value;
  return <View testID="text-field" style={[styles.field, { borderColor: focused ? theme.primary : theme.border,
    backgroundColor: theme.surface, boxShadow: focused ? '0 0 0 3px #0065F512' : '0 1px 3px #163B7310' }, borderless && {borderWidth:0,backgroundColor:'transparent',boxShadow:'none',paddingHorizontal:0}]}>
    <View style={styles.copy}>
      {showLabel && <ThemedText style={[styles.label, { color: theme.textSecondary }]}>{label}</ThemedText>}
      <TextInput {...props} ref={inputRef} testID="brand-input" accessibilityLabel={props.accessibilityLabel ?? label}
        value={value} onChangeText={onChangeText} placeholder={showLabel ? placeholder : label}
        placeholderTextColor={theme.textSecondary} underlineColorAndroid="transparent"
        onFocus={event => { setFocused(true); onFocus?.(event); }}
        onBlur={event => { setFocused(false); onBlur?.(event); }}
        style={[styles.input, { color: theme.text, fontSize: 16 }]} />
    </View>
    {trailing}
  </View>;
}
const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 58, borderWidth: 1, borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 7, gap: 8 },
  copy: { flex: 1, minWidth: 0, justifyContent: 'center' },
  label: { fontSize: 12, lineHeight: 17, fontWeight: '500' },
  input: { fontFamily: Fonts.sans, fontWeight: '400', lineHeight: 24, minHeight: 24, padding: 0, margin: 0, width: '100%' },
});
