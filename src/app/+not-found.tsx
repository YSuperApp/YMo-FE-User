import { router } from 'expo-router';
import { AppRoutes } from '@/navigation/routes';
import { FeedbackState } from '@/components/brand/feedback-state';
import { PageShell } from '@/components/brand/page-shell';

export default function NotFoundScreen() {
  return <PageShell><FeedbackState kind="error" headingLevel={1} title="Không tìm thấy trang" description="Trang bạn tìm không còn ở đây. Hãy quay về để bắt đầu hành trình mới." actionLabel="Về trang chủ" onAction={() => router.replace(AppRoutes.home.href)} /></PageShell>;
}
