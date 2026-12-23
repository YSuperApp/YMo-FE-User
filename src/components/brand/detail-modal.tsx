import type { PropsWithChildren } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { AnchoredOverlayHost, AnchoredOverlayScrollView } from './anchored-overlay';
import { AppIcon } from './app-icon';

export function DetailModal({ visible, title, onClose, children }: PropsWithChildren<{
  visible: boolean; title: string; onClose: () => void;
}>) {
  const theme = useTheme();
  return <Modal visible={visible} transparent animationType={Platform.OS === 'web' ? 'none' : 'fade'} onRequestClose={onClose} aria-label={title}>
    <SafeAreaView style={styles.backdrop}>
      <AnchoredOverlayHost accessibilityViewIsModal style={styles.overlayHost}><View style={[styles.dialog, { backgroundColor: theme.surface }]}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <ThemedText accessibilityRole="header" aria-level={2} style={styles.title}>{title}</ThemedText>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Đóng" style={styles.close}>
            <AppIcon name="close" />
          </Pressable>
        </View>
        <AnchoredOverlayScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">{children}</AnchoredOverlayScrollView>
      </View></AnchoredOverlayHost>
    </SafeAreaView>
  </Modal>;
}
const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#071A3E80', justifyContent: 'center', alignItems: 'center', padding: 16 },
  overlayHost: { justifyContent: 'center', alignItems: 'center' },
  dialog: { width: '100%', maxWidth: 560, maxHeight: '92%', borderRadius: 24, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingLeft: 24, borderBottomWidth: 1 },
  title: { fontSize: 22, fontWeight: '700', flex: 1 }, close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 24, gap: 20 },
});
