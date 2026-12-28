import { router,useIsFocused } from 'expo-router';
import { StyleSheet,View } from 'react-native';
import { PageShell } from '@/components/brand/page-shell';
import { ActionButton } from '@/components/brand/action-button';
import { FeedbackState } from '@/components/brand/feedback-state';
import { ThemedText } from '@/components/themed-text';
import { AppRoutes } from '@/navigation/routes';
import { useSession } from '../session/session-provider';
import { useBooking } from '../booking/booking-provider';
import { HistoryTripCard } from './history-trip-card';
import { HistoryTripDetail } from './history-trip-detail';
import { useHistory } from './use-history';

export function HistoryScreen(){
  const {state}=useSession(),focused=useIsFocused();
  return <PageShell>
    <ThemedText nativeID="ymo-page-heading" accessibilityRole="header" aria-level={1} style={styles.title}>Lịch sử chuyến</ThemedText>
    {state.status!=='active'?<FeedbackState kind="empty" icon="history" title="Đăng nhập để xem lịch sử" description="Các chuyến đã kết thúc của bạn sẽ xuất hiện tại đây." actionLabel="Đăng nhập" onAction={()=>router.push(AppRoutes.account.href)}/>
      :focused?<HistoryContent key={JSON.stringify([state.identity,state.expiresAt])}/>:null}
  </PageShell>;
}
function HistoryContent(){
  const history=useHistory(),{setPrivateDraft}=useBooking();
  if(history.selected)return <View nativeID="ymo-history-content" style={styles.content}>
    <ActionButton label="Quay lại lịch sử" icon="back" variant="secondary" onPress={history.close}/>
    {history.detailBusy?<FeedbackState kind="loading" title="Đang tải chi tiết" description="Vui lòng chờ trong giây lát."/>
      :history.detail?<HistoryTripDetail detail={history.detail} onRebook={draft=>{setPrivateDraft(draft);router.push(AppRoutes.booking.href);}}/>
      :<FeedbackState kind="error" title="Không tải được chi tiết" description={history.detailError} actionLabel="Thử lại" onAction={()=>void history.open(history.selected!)}/>}
  </View>;
  return <View nativeID="ymo-history-content" style={styles.content}>
    <View style={styles.actions}>
      <ActionButton label="Chuyến đang hoạt động" variant="secondary" icon="map" onPress={()=>router.push(AppRoutes.booking.href)}/>
      <ActionButton label="Làm mới" variant="secondary" disabled={history.pending} onPress={history.refresh}/>
    </View>
    {history.pending&&!history.items.length?<FeedbackState kind="loading" title="Đang tải lịch sử" description="Vui lòng chờ trong giây lát."/>
      :!history.items.length?history.error?<FeedbackState kind="error" title="Không tải được lịch sử" description={history.error} actionLabel="Thử lại" onAction={history.refresh}/>
      :<FeedbackState kind="empty" icon="history" title="Chưa có chuyến đi" description="Các chuyến đã kết thúc sẽ được lưu tại đây." actionLabel="Đặt xe ngay" onAction={()=>router.push(AppRoutes.home.href)}/>
      :<>
        {history.items.map(item=><HistoryTripCard key={item.id} item={item} onOpen={()=>void history.open(item.id)}/>)}
        {!!history.error&&<ThemedText accessibilityLiveRegion="polite" themeColor="textSecondary">{history.error}</ThemedText>}
        {history.cursor&&<ActionButton label={history.error?'Thử tải thêm':'Tải thêm chuyến'} variant="secondary" busy={history.pending} onPress={history.more}/>}
      </>}
  </View>;
}
const styles=StyleSheet.create({
  title:{fontSize:30,lineHeight:40,fontWeight:'700'},
  content:{width:'100%',maxWidth:780,alignSelf:'center',gap:12},
  actions:{flexDirection:'row',flexWrap:'wrap',gap:8,alignItems:'center'},
});
