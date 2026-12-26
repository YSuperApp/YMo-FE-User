import type { PropsWithChildren } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { PlaceSuggestion } from './places-model';

export type PopupStatus = 'loading' | 'ready' | 'error';
type Props = {
  id: string;
  label: string;
  status: PopupStatus;
  suggestions: PlaceSuggestion[];
  activeIndex: number;
  maxHeight: number;
  loadingLabel: string;
  onChoose: (item: PlaceSuggestion) => void;
};

export function PlaceSearchPopup({ id, label, status, suggestions, activeIndex, maxHeight, loadingLabel, onChoose }: Props) {
  const theme = useTheme();
  const showOptions = status === 'ready' && suggestions.length > 0;
  const listHeight = Math.max(30, maxHeight - 35);
  return <View nativeID={id + '-popup'} style={[styles.popup, { maxHeight, borderColor: theme.border, backgroundColor: theme.surface }]}>
    {showOptions ? <>
      <PlaceOptions id={id} label={label} height={listHeight}>
        {suggestions.map((item, index) => <Pressable key={item.placeId} nativeID={id + '-' + index} role="option"
          accessibilityLabel={item.label} accessibilityState={{ selected: index === activeIndex }} onPress={() => onChoose(item)}
          style={({ pressed }) => [styles.option, { backgroundColor: pressed || index === activeIndex ? theme.backgroundSelected : theme.surface }]}>
          <ThemedText type="small">{item.label}</ThemedText>
        </Pressable>)}
      </PlaceOptions>
      <View style={styles.attribution}>{Platform.OS === 'web'
        ? <span translate="no" style={{ fontSize: 12, color: theme.textSecondary, fontWeight: 400 }}>Google Maps</span>
        : <ThemedText style={{ fontSize: 12, color: theme.textSecondary, fontWeight: '400' }}>Google Maps</ThemedText>}</View>
    </> : <ThemedText type="small" accessibilityLiveRegion="polite" style={[styles.message, status === 'error' && { color: theme.danger }]}>
      {status === 'loading' ? loadingLabel : status === 'error' ? 'Chưa kết nối được dịch vụ gợi ý. Hãy thử lại, dùng GPS hoặc chọn trên bản đồ.' : 'Không tìm thấy địa điểm phù hợp. Hãy thêm tên đường, tỉnh/thành phố rồi chọn kết quả.'}
    </ThemedText>}
  </View>;
}

function PlaceOptions({ id, label, height, children }: PropsWithChildren<{ id: string; label: string; height: number }>) {
  return Platform.OS === 'web'
    ? <div id={id} role="listbox" aria-label={label} style={{ maxHeight: height, overflowY: 'auto' }}>{children}</div>
    : <ScrollView nativeID={id} accessibilityRole="list" accessibilityLabel={label} keyboardShouldPersistTaps="always" nestedScrollEnabled style={{ maxHeight: height }}>{children}</ScrollView>;
}

const styles = StyleSheet.create({
  popup: { borderWidth: 1, borderRadius: 12, overflow: 'hidden', boxShadow: '0px 8px 22px #14244126', elevation: 8 },
  option: { minHeight: 48, justifyContent: 'center', paddingVertical: 10, paddingHorizontal: 12 },
  attribution: { paddingVertical: 7, paddingHorizontal: 12, alignItems: 'flex-end' },
  message: { padding: 12 },
});
