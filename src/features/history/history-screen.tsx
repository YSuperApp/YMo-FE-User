import {useMemo,useState,type ReactNode} from 'react';
import {router,useIsFocused} from 'expo-router';
import {ActivityIndicator,Pressable,SectionList,StyleSheet,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {HistoryIcon} from './history-icon';
import {FeedbackState} from '@/components/brand/feedback-state';
import {ThemedText as Text} from '@/components/themed-text';
import {useLayoutMode} from '@/hooks/use-layout-mode';
import {AppRoutes} from '@/navigation/routes';
import {useDetailChrome} from '@/navigation/navigation-chrome';
import {useSession} from '../session/session-provider';
import {useBooking} from '../booking/booking-provider';
import {HistoryTripCard} from './history-trip-card';
import {HistoryTripRating} from './history-trip-rating';
import {HistoryTripDetail} from './history-trip-detail';
import {HistoryDetailBanner} from './history-detail-banner';
import {HistoryDatePicker} from './history-date-picker';
import {HistoryStatusFilter} from './history-status-filter';
import {historyDayKey,historyDayLabel} from './history-calendar';
import {groupHistoryByDay,type HistoryFilter,type HistoryItem} from './history-model';
import {historyColors as c} from './history-colors';
import {useHistory} from './use-history';

function HistoryHeading({children}:{children?:ReactNode}){
  return <View style={s.header}><View style={s.headingRow}><Text nativeID="ymo-history-heading" accessibilityRole="header" aria-level={1} numberOfLines={1} style={s.title}>Chuyến đi</Text><View style={s.headerActions}>{children}</View></View></View>;
}
export function HistoryScreen(){
  const {state}=useSession(),focused=useIsFocused();
  return <SafeAreaView nativeID="ymo-history-page" role="main" edges={['left','right']} style={s.safe}>
    {state.status==='active'&&focused?<HistoryContent key={JSON.stringify([state.identity,state.expiresAt])}/>:<View style={s.content}><HistoryHeading/><FeedbackState kind="empty" icon="history" title="Đăng nhập để xem lịch sử" description="Các chuyến đã kết thúc của bạn sẽ xuất hiện tại đây." actionLabel="Đăng nhập" onAction={()=>router.push(AppRoutes.account.href)}/></View>}
  </SafeAreaView>;
}
type DaySection={key:string;date:string;count:number;data:HistoryItem[]};
function HistoryContent(){
  const [status,setStatus]=useState<HistoryFilter['status']>('all'),[date,setDate]=useState<string|null>(null);
  const [calendarOpen,setCalendarOpen]=useState(false),[collapsed,setCollapsed]=useState<Set<string>>(()=>new Set());
  const [ratingTripId,setRatingTripId]=useState<string|null>(null);
  const history=useHistory({status,date}),{setPrivateDraft}=useBooking(),{wide,compact}=useLayoutMode();
  useDetailChrome(!!history.selected||!!ratingTripId&&compact);
  const today=historyDayKey(new Date().toISOString());
  const groups=useMemo(()=>groupHistoryByDay(history.items),[history.items]);
  const sections=groups.map(group=>({key:group.key,date:group.key,count:group.items.length,data:collapsed.has(group.key)?[]:group.items}));
  const bottom=wide?20:112;
  function changeStatus(value:HistoryFilter['status']){setStatus(value);setCollapsed(new Set());}
  function selectDate(value:string|null){setDate(value);setCollapsed(new Set());setCalendarOpen(false);}
  function clearFilters(){changeStatus('all');selectDate(null);}
  function toggleDay(key:string){setCollapsed(previous=>{const next=new Set(previous);if(next.has(key))next.delete(key);else next.add(key);return next;});}
  if(ratingTripId&&compact)return <HistoryTripRating key={ratingTripId} tripId={ratingTripId} onClose={()=>setRatingTripId(null)}/>;
  if(history.selected)return history.detail?<HistoryTripDetail key={history.detail.trip.id} detail={history.detail} onBack={history.close} onRebook={draft=>{setPrivateDraft(draft);router.push(AppRoutes.booking.href);}}/>:<View style={{flex:1,width:'100%'}}><HistoryDetailBanner wide={wide} onBack={history.close}/>{history.detailBusy?<FeedbackState kind="loading" title="Đang tải chi tiết" description="Vui lòng chờ trong giây lát."/>:<FeedbackState kind="error" title="Không tải được chi tiết" description={history.detailError} actionLabel="Thử lại" onAction={()=>void history.open(history.selected!)}/>}</View>;
  return <View style={s.content}>
    <HistoryHeading>
      <HistoryStatusFilter value={status} onChange={changeStatus}/>
      <Pressable accessibilityRole="button" accessibilityLabel="Chọn ngày xem chuyến đi" aria-expanded={calendarOpen} accessibilityState={{expanded:calendarOpen}} hitSlop={4} onPress={()=>setCalendarOpen(true)} style={({pressed})=>[s.calendarButton,date&&s.calendarActive,{opacity:pressed?0.65:1}]}><HistoryIcon name="calendar" size={24} color={c.primary}/></Pressable>
    </HistoryHeading>
    {date&&<View style={s.dateFilter}><HistoryIcon name="calendar" size={15} color={c.primary}/><Text style={s.dateText}>Ngày {date.split('-').reverse().join('/')}</Text><Pressable accessibilityRole="button" accessibilityLabel="Bỏ lọc ngày" onPress={()=>selectDate(null)} style={s.clearDate}><HistoryIcon name="close" size={16} color={c.primary}/></Pressable></View>}
    <SectionList<HistoryItem,DaySection>
      nativeID="ymo-history-list" key={`${status}:${date??'all'}`} sections={sections} keyExtractor={item=>item.id}
      style={{flex:1}} contentContainerStyle={[{paddingBottom:bottom},!groups.length&&{flexGrow:1}]}
      showsVerticalScrollIndicator={false} stickySectionHeadersEnabled
      onEndReached={()=>{if(!history.pending&&!history.error)history.more();}} onEndReachedThreshold={0.3}
      onRefresh={history.refresh} refreshing={history.pending&&!history.items.length}
      renderSectionHeader={({section})=><Pressable accessibilityRole="button" accessibilityLabel={`${historyDayLabel(section.date,today)}, ${section.count} chuyến`} aria-expanded={!collapsed.has(section.key)} accessibilityState={{expanded:!collapsed.has(section.key)}} onPress={()=>toggleDay(section.key)} style={s.dayHeader}><View style={s.dayTitleRow}><Text style={s.dayTitle}>{historyDayLabel(section.date,today)}</Text><View style={{transform:[{rotate:collapsed.has(section.key)?'0deg':'90deg'}]}}><HistoryIcon name="arrow" size={13}/></View></View><Text style={s.dayCount}>{section.count} chuyến</Text></Pressable>}
      renderItem={({item})=><HistoryTripCard item={item} onOpen={()=>void history.open(item.id)} onRate={()=>setRatingTripId(item.id)}/>}
      ListEmptyComponent={history.pending?<View style={s.feedback}><ActivityIndicator color={c.primary}/><Text style={s.emptyDescription}>Đang tải chuyến đi...</Text></View>:history.error?<View style={s.empty}><Text accessibilityRole="header" style={s.emptyTitle}>Không tải được lịch sử</Text><Text style={s.emptyDescription}>{history.error}</Text><Pressable accessibilityRole="button" onPress={history.refresh} style={s.resetButton}><Text style={s.resetText}>Thử lại</Text></Pressable></View>:<View style={s.empty}><View style={s.emptyIcon}><HistoryIcon name="car" size={36} color={c.primary}/></View><Text style={s.emptyTitle}>Chưa có chuyến đi</Text><Text style={s.emptyDescription}>Không có chuyến đi phù hợp với bộ lọc đã chọn.</Text><Pressable accessibilityRole="button" onPress={clearFilters} style={s.resetButton}><Text style={s.resetText}>Xem tất cả chuyến đi</Text></Pressable></View>}
      ListFooterComponent={history.items.length>0&&history.pending?<View style={s.feedback}><ActivityIndicator color={c.primary}/><Text style={s.emptyDescription}>Đang tải thêm chuyến đi...</Text></View>:history.items.length>0&&history.error?<View style={s.feedback}><Text style={s.emptyDescription}>{history.error}</Text><Pressable accessibilityRole="button" onPress={history.cursor?history.more:history.refresh} style={s.resetButton}><Text style={s.resetText}>Thử lại</Text></Pressable></View>:undefined}
    />
    {calendarOpen&&<HistoryDatePicker selectedDate={date} today={today} onSelect={selectDate} onClose={()=>setCalendarOpen(false)}/>}
    {ratingTripId&&<HistoryTripRating key={ratingTripId} tripId={ratingTripId} onClose={()=>setRatingTripId(null)}/>}
  </View>;
}
const s=StyleSheet.create({
  safe:{flex:1,backgroundColor:c.background},content:{flex:1,width:'100%',maxWidth:600,alignSelf:'center',backgroundColor:c.surface},
  header:{backgroundColor:c.background,paddingHorizontal:16,paddingTop:14,paddingBottom:14},headingRow:{height:44,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12},title:{flexShrink:1,color:'#12172F',fontSize:28,lineHeight:36,fontWeight:'800',letterSpacing:-0.6},headerActions:{flexDirection:'row',alignItems:'center',gap:8},
  calendarButton:{width:40,height:36,borderWidth:1.3,borderColor:c.primary,borderRadius:10,alignItems:'center',justifyContent:'center'},calendarActive:{backgroundColor:'#D9EAFF'},
  dateFilter:{flexDirection:'row',alignItems:'center',paddingLeft:16,paddingRight:8,gap:7,minHeight:40,borderBottomWidth:1,borderBottomColor:c.border},dateText:{flex:1,fontSize:12,lineHeight:20,color:c.primary,fontWeight:'600'},clearDate:{width:40,height:40,alignItems:'center',justifyContent:'center'},
  dayHeader:{minHeight:34,paddingHorizontal:16,paddingVertical:7,backgroundColor:c.section,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12},dayTitleRow:{flexDirection:'row',alignItems:'center',gap:6},dayTitle:{color:'#171C32',fontSize:14,lineHeight:20,fontWeight:'700'},dayCount:{fontSize:12,lineHeight:18,color:'#687184'},
  feedback:{alignItems:'center',paddingHorizontal:24,paddingVertical:20,gap:10},empty:{flex:1,alignItems:'center',justifyContent:'center',paddingHorizontal:32,paddingVertical:56,gap:12},emptyIcon:{width:76,height:76,borderRadius:38,backgroundColor:c.primarySoft,alignItems:'center',justifyContent:'center',marginBottom:4},
  emptyTitle:{fontSize:19,lineHeight:27,fontWeight:'700',color:c.ink},emptyDescription:{fontSize:14,lineHeight:22,textAlign:'center',color:'#687184',maxWidth:260},resetButton:{minHeight:44,paddingHorizontal:20,marginTop:6,backgroundColor:c.primary,borderRadius:12,alignItems:'center',justifyContent:'center'},resetText:{color:c.surface,fontSize:14,lineHeight:22,fontWeight:'600'},detail:{padding:16,gap:12},
});
