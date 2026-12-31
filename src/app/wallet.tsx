import { router } from 'expo-router';
import { FeedbackState } from '@/components/brand/feedback-state';
import { PageShell } from '@/components/brand/page-shell';
import { AppRoutes } from '@/navigation/routes';

/** Compatibility screen for old deep links; deliberately no wallet, payments or external redirect. */
export default function LegacyWalletScreen(){
  return <PageShell><FeedbackState kind="empty" icon="history" headingLevel={1} title="Xem lịch sử chuyến đi"
    description="YMo không còn mục ví riêng. Bạn có thể xem những chuyến đã hoàn thành tại Lịch sử chuyến đi."
    actionLabel="Mở lịch sử chuyến đi" onAction={()=>router.replace(AppRoutes.history.href)}/></PageShell>;
}
