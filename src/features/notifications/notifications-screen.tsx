import {useCallback,useEffect,useState} from 'react';
import {router,useIsFocused} from 'expo-router';
import {Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppIcon} from '@/components/brand/app-icon';
import {FeedbackState} from '@/components/brand/feedback-state';
import {ThemedText as Text} from '@/components/themed-text';
import {useLayoutMode} from '@/hooks/use-layout-mode';
import {AppRoutes} from '@/navigation/routes';
import {useSession} from '../session/session-provider';
import {useCustomerNotifications} from './customer-notifications-context';
import {customerNoticeSections,notificationTime} from './notification-sections';

export function NotificationsScreen(){
 const {state}=useSession(),{page,error,refresh,read,readAll,markingAll}=useCustomerNotifications();
 const focused=useIsFocused(),active=state.status==='active';
 const {compact}=useLayoutMode();
 const [busy,setBusy]=useState(false);
 const [unreadOnly,setUnreadOnly]=useState(false);
 const sections=customerNoticeSections(page.items,unreadOnly);
 const reload=useCallback(async()=>{setBusy(true);try{await refresh();}finally{setBusy(false);}},[refresh]);
 useEffect(()=>{if(!focused||!active)return;const timer=setTimeout(()=>void reload(),0);return()=>clearTimeout(timer);},[focused,active,reload]);
 return <SafeAreaView nativeID="ymo-notifications-page" role="main" accessibilityLabel="Thông báo" edges={['left','right']} style={s.safe}>
  <View style={s.content}>
   {active?<>
    <View style={s.toolbar}>
    <View accessibilityRole="tablist" style={s.tabs}>
     {[{label:'Tất cả',unread:false},{label:'Chưa đọc',unread:true}].map(tab=><Pressable key={tab.label} accessibilityRole="tab" accessibilityLabel={tab.label} accessibilityState={{selected:unreadOnly===tab.unread}} aria-selected={unreadOnly===tab.unread} onPress={()=>setUnreadOnly(tab.unread)} style={s.tab}>
      <Text style={[s.tabText,unreadOnly===tab.unread&&s.selectedText]}>{tab.label}</Text>{unreadOnly===tab.unread&&<View style={s.indicator}/>}
     </Pressable>)}
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel="Đọc tất cả" disabled={page.unreadCount===0||markingAll} accessibilityState={{disabled:page.unreadCount===0||markingAll,busy:markingAll}} onPress={()=>void readAll()} style={({pressed})=>[s.readAll,(page.unreadCount===0||markingAll)&&s.disabled,pressed&&{opacity:0.65}]}>
     <AppIcon name="check" size={20} color="#0065FF"/><Text style={s.readAllText}>{markingAll?'Đang đánh dấu…':'Đọc tất cả'}</Text>
    </Pressable>
    </View>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[s.list,compact&&s.mobileList]}>
    {!!error&&<Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.error}>{error}</Text>}
    {!sections.length?(busy?<FeedbackState kind="loading" title="Đang tải thông báo" description="Vui lòng chờ trong giây lát."/>:!error&&<FeedbackState kind="empty" icon="bell" title={unreadOnly?'Bạn đã xem hết thông báo':'Chưa có thông báo'} description={unreadOnly?'Không còn thông báo chưa đọc trong danh sách.':'Thông báo mới sẽ xuất hiện tại đây.'} {...(unreadOnly?{actionLabel:'Xem tất cả thông báo',onAction:()=>setUnreadOnly(false)}:{})}/>):sections.map(section=><View key={section.date}>
     <Text accessibilityRole="header" aria-level={2} style={s.dayTitle}>{section.title}</Text>
     {section.data.map(item=><Pressable key={item.id} accessibilityRole="button" accessibilityLabel={item.title} accessibilityHint={item.readAt?'Đã đọc. Mở lịch đặt xe':'Chưa đọc. Mở lịch đặt xe'}
      onPress={()=>{if(!item.readAt)void read(item.id);router.push(AppRoutes.schedule.href);}} style={({pressed})=>[s.notice,item.readAt?s.read:s.unread,compact&&s.mobileCard,{opacity:pressed?0.65:1}]}>
      <View style={s.noticeIcon}><AppIcon name={item.kind==='dispatched'?'car':'calendar'} size={27} color="#0065FF"/></View>
      <View style={s.noticeCopy}><Text style={s.title}>{item.title}</Text><Text numberOfLines={2} style={s.body}>{item.body}</Text>
       <Text style={s.date}>{section.title}, {notificationTime(item.createdAt)}{!item.readAt?' · Chưa đọc':''}</Text>
      </View>{!item.readAt&&<View accessibilityLabel="Chưa đọc" style={s.dot}/>}
     </Pressable>)}
    </View>)}
   </ScrollView></>:<FeedbackState kind="empty" icon="bell" title="Đăng nhập để xem thông báo" description="Đăng nhập để xem thông báo về chuyến đi của bạn." actionLabel="Đăng nhập" onAction={()=>router.push(AppRoutes.account.href)}/>}
  </View>
 </SafeAreaView>;
}
const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:'#FFFFFF'},content:{flex:1,width:'100%',maxWidth:600,alignSelf:'center'},
 toolbar:{flexDirection:'row',alignItems:'center',borderBottomWidth:1,borderBottomColor:'#DCE6F8',marginHorizontal:16,paddingTop:8},readAll:{minHeight:44,flexDirection:'row',alignItems:'center',gap:6,marginLeft:'auto',paddingLeft:8,flexShrink:1},readAllText:{flexShrink:1,color:'#0065FF',fontSize:13,lineHeight:20,fontWeight:'600'},disabled:{opacity:0.45},
 tabs:{flexDirection:'row',alignSelf:'stretch'},tab:{minHeight:44,minWidth:80,alignItems:'center',justifyContent:'center',paddingHorizontal:12},tabText:{fontSize:14,lineHeight:21,color:'#53617C'},selectedText:{color:'#0065FF',fontWeight:'700'},indicator:{position:'absolute',left:0,right:0,bottom:-1,height:3,borderRadius:2,backgroundColor:'#0065FF'},
 list:{paddingHorizontal:12,paddingBottom:112},mobileList:{paddingHorizontal:0},mobileCard:{borderRadius:0},dayTitle:{fontSize:18,lineHeight:26,fontWeight:'800',color:'#101432',marginTop:16,marginBottom:10,paddingHorizontal:10},
 notice:{flexDirection:'row',alignItems:'flex-start',gap:10,padding:10,minHeight:76,marginBottom:5},unread:{backgroundColor:'#EAF7FE',borderRadius:11},read:{borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:'#DFE9F9'},noticeIcon:{width:43,height:43,borderRadius:12,backgroundColor:'#E0F2FF',alignItems:'center',justifyContent:'center',marginTop:3},noticeCopy:{flex:1,minWidth:0,gap:3},title:{fontSize:14,lineHeight:20,fontWeight:'800',color:'#101432'},body:{fontSize:12,lineHeight:18,color:'#53617C'},date:{fontSize:11,lineHeight:16,color:'#657796'},dot:{width:7,height:7,borderRadius:4,backgroundColor:'#FF8A00',marginTop:10},error:{fontSize:12,lineHeight:19,color:'#C32B41',padding:12},
});
