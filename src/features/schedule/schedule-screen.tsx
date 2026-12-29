import {useState} from 'react';
import {router,useIsFocused} from 'expo-router';
import {ActivityIndicator,FlatList,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppIcon} from '@/components/brand/app-icon';
import {FeedbackState} from '@/components/brand/feedback-state';
import {ThemedText as Text} from '@/components/themed-text';
import {useDetailChrome} from '@/navigation/navigation-chrome';
import {useLayoutMode} from '@/hooks/use-layout-mode';
import {useSession} from '../session/session-provider';
import {historyColors as c} from '../history/history-colors';
import type {ScheduleFilter} from './schedule-model';
import {ScheduleCard} from './schedule-card';
import {useSchedules} from './use-schedules';
import {ScheduleTripDetail} from './schedule-trip-detail';

export function ScheduleScreen() {
  const {state}=useSession();const focused=useIsFocused();
  return <SafeAreaView nativeID="ymo-schedule-page" role="main" edges={['left','right']} style={s.safe}>
    {state.status==='active'?focused?<ScheduleContent key={JSON.stringify(state.identity)}/>:null:<View style={s.content}>
      <FeedbackState kind="empty" icon="calendar" title="Đăng nhập để xem lịch đặt xe" description="Lịch sắp tới và lịch đã hủy của bạn sẽ xuất hiện tại đây." actionLabel="Đăng nhập" onAction={()=>router.push('/account')}/>
    </View>}
  </SafeAreaView>;
}
function ScheduleContent() {
  const [status,setStatus]=useState<ScheduleFilter>('upcoming');const schedules=useSchedules(status);const {wide,compact}=useLayoutMode();
  useDetailChrome(!!schedules.selected);
  if(schedules.selected)return <View style={s.content}>
    <View style={s.detailHeader}><Pressable accessibilityRole="button" accessibilityLabel="Quay lại lịch đặt xe" onPress={schedules.close} disabled={schedules.detailBusy} style={s.back}><AppIcon name="back" size={23} color={c.primary}/></Pressable><Text accessibilityRole="header" aria-level={1} style={s.detailTitle}>Chi tiết lịch đặt xe</Text></View>
    <ScrollView contentContainerStyle={[s.detail,compact&&{paddingHorizontal:0}]}>
      {schedules.detail?<ScheduleTripDetail key={schedules.detail.id} trip={schedules.detail} busy={schedules.detailBusy} error={schedules.detailError} onCancel={()=>void schedules.cancel()} onRefresh={()=>void schedules.open(schedules.selected!,true)} onRetry={()=>router.push('/')}/>
        :<FeedbackState kind={schedules.detailBusy?'loading':'error'} title={schedules.detailBusy?'Đang tải lịch đặt xe':'Chưa tải được chi tiết'} description={schedules.detailError||'Vui lòng chờ trong giây lát.'} actionLabel="Thử lại" onAction={()=>void schedules.open(schedules.selected!)}/>}
    </ScrollView>
  </View>;
  const emptyTitle=status==='upcoming'?'Chưa có lịch sắp tới':'Chưa có lịch đã hủy';
  return <View style={s.content}>
    <View style={s.tabsWrap}><View accessibilityRole="tablist" style={s.tabs}>
      {([{id:'upcoming',label:'Sắp tới',icon:'calendar'},{id:'cancelled',label:'Đã hủy',icon:'cancel'}] as const).map(tab=><Pressable key={tab.id} accessibilityRole="tab" accessibilityLabel={tab.label} accessibilityState={{selected:status===tab.id}} aria-selected={status===tab.id} onPress={()=>setStatus(tab.id)} style={[s.tab,status===tab.id&&s.activeTab]}>
        <AppIcon name={tab.icon} size={18} color={status===tab.id?'#FFFFFF':'#182B4E'}/><Text style={[s.tabText,status===tab.id&&s.activeText]}>{tab.label}</Text>
      </Pressable>)}
    </View></View>
    <FlatList data={schedules.items} keyExtractor={item=>item.id} renderItem={({item})=><ScheduleCard item={item} onOpen={()=>void schedules.open(item.id)}/>}
      showsVerticalScrollIndicator={false} contentContainerStyle={[s.list,{paddingBottom:wide?24:112},!schedules.items.length&&s.emptyList]}
      ItemSeparatorComponent={()=><View style={{height:12}}/>} refreshing={schedules.pending&&!schedules.loadingMore&&schedules.items.length>0} onRefresh={schedules.refresh}
      onEndReached={schedules.more} onEndReachedThreshold={0.4}
      ListEmptyComponent={schedules.pending?<View style={s.loading}><ActivityIndicator color={c.primary}/><Text style={s.feedbackText}>Đang tải lịch đặt xe…</Text></View>
        :schedules.error?<FeedbackState kind="error" title="Chưa tải được lịch đặt xe" description={schedules.error} actionLabel="Thử lại" onAction={schedules.refresh}/>
        :<FeedbackState kind="empty" icon="calendar" title={emptyTitle} description={status==='upcoming'?'Chọn giờ đón và xác nhận đặt xe để tạo lịch mới.':'Các lịch bạn đã hủy sẽ được lưu tại đây.'} {...(status==='upcoming'?{actionLabel:'Đặt xe',onAction:()=>router.push('/')}:{})}/>}
      ListFooterComponent={schedules.items.length>0&&schedules.error?<View style={s.loading}><Text style={s.feedbackText}>{schedules.error}</Text><Pressable accessibilityRole="button" onPress={schedules.retry} style={s.retry}><Text type="linkPrimary">Thử lại</Text></Pressable></View>
        :schedules.pending&&schedules.loadingMore?<View style={s.loading}><ActivityIndicator color={c.primary}/></View>:undefined}
    />
  </View>;
}
const s=StyleSheet.create({
  safe:{flex:1,backgroundColor:c.background},content:{flex:1,width:'100%',maxWidth:600,alignSelf:'center'},
  tabsWrap:{paddingHorizontal:16,paddingTop:16,paddingBottom:18},tabs:{flexDirection:'row',alignSelf:'flex-start',maxWidth:'100%',borderRadius:13,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#DCE8FA',overflow:'hidden'},
  tab:{minHeight:40,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7,paddingHorizontal:17,paddingVertical:8,borderRadius:12},activeTab:{backgroundColor:'#0065FF'},tabText:{fontSize:13,lineHeight:20,fontWeight:'700',color:'#182B4E'},activeText:{color:'#FFFFFF'},
  list:{paddingTop:2},emptyList:{flexGrow:1},loading:{padding:24,alignItems:'center',gap:10},feedbackText:{fontSize:13,lineHeight:21,color:c.secondary,textAlign:'center'},retry:{minHeight:44,justifyContent:'center',paddingHorizontal:16},
  detailHeader:{flexDirection:'row',alignItems:'center',gap:8,padding:12},back:{width:44,height:44,alignItems:'center',justifyContent:'center'},detailTitle:{flex:1,fontSize:20,lineHeight:28,fontWeight:'700',color:c.ink},detail:{paddingHorizontal:8,paddingBottom:24},
});
