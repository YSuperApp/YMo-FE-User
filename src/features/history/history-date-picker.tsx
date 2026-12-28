import {useEffect,useRef,useState,type ComponentRef} from 'react';
import {Modal,Platform,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {HistoryIcon} from './history-icon';
import {ThemedText as Text} from '@/components/themed-text';
import {buildCalendarDays,isHistoryDate,shiftCalendarMonth} from './history-calendar';
import {historyColors as c} from './history-colors';

export function HistoryDatePicker({selectedDate,today,onSelect,onClose}:{selectedDate:string|null;today:string;onSelect:(date:string|null)=>void;onClose:()=>void}){
  const [month,setMonth]=useState((selectedDate??today).slice(0,7));
  const close=useRef<ComponentRef<typeof View>>(null);
  const [year,monthNumber]=month.split('-').map(Number),days=buildCalendarDays(month);
  const weeks=Array.from({length:days.length/7},(_,index)=>days.slice(index*7,index*7+7));
  useEffect(()=>{
    if(Platform.OS!=='web')return;
    const key=(event:KeyboardEvent)=>{if(event.key==='Escape')onClose();};
    document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);
  },[onClose]);
  return <Modal transparent animationType={Platform.OS==='web'?'none':'fade'} onRequestClose={onClose} onShow={()=>close.current?.focus()}>
    <View style={s.backdrop}>
      <Pressable accessible={false} focusable={false} onPress={onClose} style={StyleSheet.absoluteFill}/>
      <View role="dialog" aria-modal accessibilityViewIsModal accessibilityLabel="Chọn ngày chuyến đi" style={s.dialog}>
        <ScrollView bounces={false} style={{flexGrow:0}} contentContainerStyle={s.content}>
          <View style={s.heading}><Text accessibilityRole="header" style={s.title}>Chọn ngày</Text><Pressable ref={close} accessibilityRole="button" accessibilityLabel="Đóng lịch" onPress={onClose} style={s.iconButton}><HistoryIcon name="close" size={21}/></Pressable></View>
          <View style={s.monthRow}>
            <Pressable accessibilityRole="button" accessibilityLabel="Tháng trước" onPress={()=>setMonth(value=>shiftCalendarMonth(value,-1))} style={s.iconButton}><View style={{transform:[{rotate:'180deg'}]}}><HistoryIcon name="arrow" size={18} color={c.primary}/></View></Pressable>
            <Text accessibilityLiveRegion="polite" style={s.month}>Tháng {monthNumber}, {year}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Tháng sau" onPress={()=>setMonth(value=>shiftCalendarMonth(value,1))} style={s.iconButton}><HistoryIcon name="arrow" size={18} color={c.primary}/></Pressable>
          </View>
          <View style={s.week}>{['T2','T3','T4','T5','T6','T7','CN'].map(day=><Text key={day} style={s.weekday}>{day}</Text>)}</View>
          {weeks.map((week,index)=><View key={index} style={s.week}>{week.map((date,i)=><View key={date??'blank-'+i} style={s.cell}>{date&&<Pressable accessibilityRole="button" accessibilityLabel={'Ngày '+date.split('-').reverse().join('/')} accessibilityState={{selected:date===selectedDate}} disabled={!isHistoryDate(date)} onPress={()=>onSelect(date)} style={({pressed})=>[s.day,date===today&&s.today,date===selectedDate&&s.selectedDay,{opacity:pressed?0.6:1}]}><Text style={[s.dayText,date===today&&s.todayText,date===selectedDate&&s.selectedText]}>{Number(date.slice(-2))}</Text></Pressable>}</View>)}</View>)}
          <Pressable accessibilityRole="button" onPress={()=>onSelect(null)} style={s.clear}><Text style={s.clearText}>Xem tất cả ngày</Text></Pressable>
        </ScrollView>
      </View>
    </View>
  </Modal>;
}
const s=StyleSheet.create({
  backdrop:{flex:1,backgroundColor:'#101C3D66',alignItems:'center',justifyContent:'center',padding:16},dialog:{width:'100%',maxWidth:380,maxHeight:'90%',borderRadius:24,backgroundColor:c.surface,overflow:'hidden'},content:{padding:20},
  heading:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},title:{fontSize:21,lineHeight:28,fontWeight:'700',color:c.ink},iconButton:{width:44,height:44,alignItems:'center',justifyContent:'center'},
  monthRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginVertical:8},month:{fontSize:16,lineHeight:24,fontWeight:'700',color:c.ink},week:{flexDirection:'row'},weekday:{flex:1,textAlign:'center',color:c.secondary,fontSize:12,lineHeight:18,fontWeight:'600',paddingVertical:8},
  cell:{flex:1,minWidth:0,height:42,alignItems:'center',justifyContent:'center'},day:{width:'100%',maxWidth:40,height:40,alignItems:'center',justifyContent:'center',borderRadius:12,borderWidth:1,borderColor:'transparent'},
  today:{borderColor:c.primary},selectedDay:{backgroundColor:c.primary,borderColor:c.primary},dayText:{color:c.ink,fontSize:14,lineHeight:22},todayText:{color:c.primary,fontWeight:'700'},selectedText:{color:c.surface},
  clear:{minHeight:46,marginTop:16,borderTopWidth:1,borderTopColor:c.border,alignItems:'center',justifyContent:'center',paddingTop:8},clearText:{color:c.primary,fontSize:14,lineHeight:22,fontWeight:'600'},
});
