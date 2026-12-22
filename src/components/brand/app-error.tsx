import type { ErrorBoundaryProps } from 'expo-router';
import { View } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { FeedbackState } from './feedback-state';

export function AppError({ retry }: ErrorBoundaryProps) {
  const theme = useTheme();
  return <View style={{ flex: 1, backgroundColor: theme.background, justifyContent: 'center' }}>
    <FeedbackState kind="error" headingLevel={1} title="Chưa thể hiển thị trang" description="Đã có lỗi xảy ra. Bạn có thể thử tải lại trang." actionLabel="Thử lại" onAction={retry} />
  </View>;
}
