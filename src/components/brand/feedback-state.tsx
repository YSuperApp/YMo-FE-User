import { StyleSheet, View } from 'react-native';
import { Radius, Spacing } from '@/constants/theme';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { ActionButton } from './action-button';
import { AppIcon, type AppIconName } from './app-icon';

type Props = { kind: 'loading' | 'empty' | 'error'; title: string; description: string;
  icon?: AppIconName; actionLabel?: string; onAction?: () => void; headingLevel?: 1 | 2 };
export function FeedbackState({ kind, title, description, icon, actionLabel, onAction, headingLevel = 2 }: Props) {
  const theme = useTheme();
  return (
    <View testID="ymo-feedback-state" style={styles.state} accessibilityLiveRegion={kind === 'error' ? 'assertive' : 'polite'}>
      {kind === 'loading' ? (
        <View style={styles.skeleton} accessibilityRole="progressbar" accessibilityLabel={title} accessibilityState={{ busy: true }}>
          {[100, 72, 88].map((width) => <View key={width} style={[styles.line, { width: width + '%' as `${number}%`, backgroundColor: theme.border }]} />)}
        </View>
      ) : (
        <View style={[styles.icon, { backgroundColor: theme.surface }]}>
          <AppIcon name={icon ?? (kind === 'error' ? 'alert' : 'map')} size={32} color={kind === 'error' ? theme.danger : theme.primary} />
        </View>
      )}
      <ThemedText accessibilityRole="header" aria-level={headingLevel} style={styles.title}>{title}</ThemedText>
      <ThemedText themeColor="textSecondary" style={styles.description}>{description}</ThemedText>
      {onAction && actionLabel && <ActionButton label={actionLabel} onPress={onAction} variant="secondary" />}
    </View>
  );
}
const styles = StyleSheet.create({
  state: { alignItems: 'center', justifyContent: 'center', gap: Spacing.three, padding: Spacing.four },
  icon: { width: 76, height: 76, borderRadius: Radius.panel, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, lineHeight: 28, fontWeight: '700', textAlign: 'center' },
  description: { textAlign: 'center', maxWidth: 320, lineHeight: 24 },
  skeleton: { width: 180, gap: Spacing.compact }, line: { height: 12, borderRadius: Radius.control },
});
