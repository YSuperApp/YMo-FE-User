import {useRef, useState, type ComponentRef} from 'react';
import {Image} from 'expo-image';
import {Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppIcon} from '@/components/brand/app-icon';
import {ThemedText} from '@/components/themed-text';
import {parsePickupTime, pickupTimeFields} from './booking-schedule-model';
import {ScheduleDateDropdown, ScheduleTimeDropdown} from './booking-schedule-dropdown';

export function BookingScheduleModal({value, onClose, onSelect}: {
  value: string | null; onClose: () => void; onSelect: (value: string | null) => void;
}) {
  const narrow = useWindowDimensions().width < 360;
  const dialogRef = useRef<ComponentRef<typeof View>>(null);
  const floatingHostRef = useRef<ComponentRef<typeof View>>(null);
  const dateRef = useRef<ComponentRef<typeof View>>(null);
  const timeRef = useRef<ComponentRef<typeof View>>(null);
  const [initial] = useState(() => pickupTimeFields(value ?? new Date(Date.now() + 3600000).toISOString()));
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time);
  const [open, setOpen] = useState<'date' | 'time' | null>(null);
  const [position, setPosition] = useState({left:0,top:0,width:0});
  const [error, setError] = useState('');
  function toggle(field: 'date' | 'time') {
    if (open === field) {setOpen(null); return;}
    const anchor = (field === 'date' ? dateRef : timeRef).current;
    floatingHostRef.current?.measureInWindow((hx, hy) => {
      dialogRef.current?.measureInWindow((dx, _dy, dw) => {
        anchor?.measureInWindow((x, y, _width, height) => {
          const width = Math.min(field === 'date' ? 248 : 176, dw - 24);
          setPosition({left:dx - hx + Math.max(12, Math.min(x - dx, dw - width - 12)), top:y - hy + height + 5, width});
          setOpen(field);
        });
      });
    });
  }
  function select() {
    const next = parsePickupTime(date, time);
    if (!next) {setError('Vui lòng chọn giờ đón sau thời điểm hiện tại.'); return;}
    if(Date.parse(next)>Date.now()+30*24*3600000){setError('Vui lòng chọn giờ đón trong vòng 30 ngày.');return;}
    onSelect(next);
  }
  return <Modal visible transparent animationType={Platform.OS === 'web' ? 'none' : 'fade'} onRequestClose={onClose} aria-label="Đặt lịch đón xe">
    <SafeAreaView style={s.backdrop}>
      <Pressable accessibilityRole="button" accessibilityLabel="Đóng bảng chọn ngày giờ" onPress={() => setOpen(null)} style={StyleSheet.absoluteFill} />
      <View ref={dialogRef} collapsable={false} nativeID="ymo-schedule-dialog" accessibilityViewIsModal style={s.dialog} onLayout={() => setOpen(null)}>
        <View style={s.header}>
          <View style={s.headerCopy}><View style={s.titleRow}><AppIcon name="calendar" size={24} color="#0780FF" />
            <ThemedText accessibilityRole="header" aria-level={2} style={s.title}>Đặt lịch đón xe</ThemedText></View>
            <ThemedText style={s.subtitle}>Chọn thời gian bạn muốn xe đến đón</ThemedText>
          </View>
          {!narrow && <View pointerEvents="none" style={s.art}><AppIcon name="calendar" size={64} color="#72B6FF" />
            <Image source={require('@/assets/booking/car4.png')} contentFit="contain" style={s.car} accessible={false} /></View>}
          <Pressable accessibilityRole="button" accessibilityLabel="Đóng" onPress={onClose} style={s.close}><AppIcon name="close" size={20} color="#263D60" /></Pressable>
        </View>
        <ScrollView showsVerticalScrollIndicator={false} style={s.scroll} contentContainerStyle={s.body} onScrollBeginDrag={() => setOpen(null)}>
          <View style={s.titleRow}><AppIcon name="car" size={20} color="#0780FF" /><ThemedText style={s.question}>Bạn muốn đón xe lúc nào?</ThemedText></View>
          <View style={s.row}>
            {([{id:'date',label:'Ngày đón',icon:'calendar',value:date},{id:'time',label:'Giờ đón',icon:'clock',value:time}] as const).map(field => <View key={field.id} style={s.field}>
              <View style={s.titleRow}><AppIcon name={field.icon} size={19} color="#0780FF" /><ThemedText style={s.label}>{field.label}</ThemedText></View>
              <Pressable ref={field.id === 'date' ? dateRef : timeRef} collapsable={false} accessibilityRole="button" accessibilityLabel={`${field.label}, ${field.value}`} accessibilityState={{expanded:open === field.id}}
                onPress={() => toggle(field.id)} style={[s.selector, open === field.id && s.selectorOpen]}>
                {!narrow && <AppIcon name={field.icon} size={18} color="#657891" />}<ThemedText style={s.fieldValue}>{field.value}</ThemedText>
                <View style={{transform:[{rotate:open === field.id ? '-90deg' : '90deg'}]}}><AppIcon name="chevron" size={17} color="#657891" /></View>
              </Pressable>
            </View>)}
          </View>
          {!!error && <ThemedText accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.error}>{error}</ThemedText>}
          <View style={s.note}>
            <View style={s.titleRow}><AppIcon name="info" size={18} color="#0878F9" /><ThemedText style={s.noteTitle}>Lưu ý</ThemedText></View>
            <ThemedText style={s.noteText}>•  Giờ theo thiết bị của bạn, định dạng 24 giờ.</ThemedText>
            <ThemedText style={s.noteText}>•  Chọn thời gian trong 30 ngày tới, sau đó bấm Đặt xe để xác nhận lưu lịch. YMo sẽ nhắc trước 30 phút và 10 phút, rồi tự động tìm tài xế khi đến giờ.</ThemedText>
          </View>
        </ScrollView>
        <View style={s.footer}>
          <Pressable accessibilityRole="button" onPress={select} style={({pressed}) => [s.confirm,{opacity:pressed ? 0.85 : 1}]}>
            <AppIcon name="calendar" size={21} color="#FFFFFF" /><ThemedText style={s.confirmText}>Xác nhận lịch đón</ThemedText>
          </Pressable>
          {value && <Pressable accessibilityRole="button" onPress={() => onSelect(null)} style={s.clear}><ThemedText style={s.clearText}>Bỏ thời gian đã chọn</ThemedText></Pressable>}
        </View>
      </View>
      <View ref={floatingHostRef} collapsable={false} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        {open && <View nativeID="ymo-schedule-floating-picker" style={[s.floating, position]}>
          {open === 'date' ? <ScheduleDateDropdown value={date} onSelect={next => {setDate(next); setOpen(null); setError('');}} />
            : <ScheduleTimeDropdown value={time} onSelect={next => {setTime(next); setError('');}} />}
        </View>}
      </View>
    </SafeAreaView>
  </Modal>;
}

const s = StyleSheet.create({
  backdrop:{flex:1,backgroundColor:'#142B5170',alignItems:'center',justifyContent:'center',padding:12},
  dialog:{width:'100%',maxWidth:460,maxHeight:'92%',backgroundColor:'#FFFFFF',borderRadius:22,boxShadow:'0 16px 54px #122B4B30'},
  floating:{position:'absolute',zIndex:30,elevation:12},
  header:{minHeight:104,padding:20,paddingRight:40,borderTopLeftRadius:22,borderTopRightRadius:22,overflow:'hidden',backgroundColor:'#EDF5FF',backgroundImage:'linear-gradient(110deg, #FFFFFF, #E2EFFF)',justifyContent:'center'},
  headerCopy:{gap:5,zIndex:1},titleRow:{flexDirection:'row',alignItems:'center',gap:8},
  title:{fontSize:20,lineHeight:28,fontWeight:'800',color:'#192C4F',letterSpacing:-0.4},
  subtitle:{fontSize:12,lineHeight:18,color:'#5B6B81',maxWidth:235},close:{position:'absolute',right:4,top:4,width:40,height:40,alignItems:'center',justifyContent:'center',zIndex:2},
  art:{position:'absolute',right:20,bottom:3,width:125,height:80,alignItems:'flex-end',opacity:0.65},car:{position:'absolute',bottom:0,left:0,width:105,height:55},
  scroll:{flexGrow:0,flexShrink:1},body:{padding:18,gap:14},question:{fontSize:14,lineHeight:21,fontWeight:'700',color:'#192C4F'},
  row:{flexDirection:'row',gap:12},
  field:{flex:1,minWidth:0,gap:7},label:{fontSize:13,lineHeight:20,fontWeight:'700',color:'#192C4F'},
  selector:{minHeight:44,flexDirection:'row',alignItems:'center',gap:7,paddingHorizontal:10,borderWidth:1,borderColor:'#CDD9EB',borderRadius:11,backgroundColor:'#FCFDFF'},
  selectorOpen:{borderColor:'#2281FF',backgroundColor:'#F0F7FF'},fieldValue:{flex:1,fontSize:12,lineHeight:20,color:'#263D60'},
  note:{backgroundColor:'#EAF3FF',padding:12,borderRadius:11,gap:4},noteTitle:{fontSize:12,lineHeight:18,fontWeight:'700',color:'#233858'},noteText:{fontSize:11,lineHeight:17,color:'#42536C'},
  error:{fontSize:12,lineHeight:18,color:'#BA3347'},footer:{paddingHorizontal:18,paddingBottom:18,paddingTop:8,gap:4},
  confirm:{minHeight:46,borderRadius:13,backgroundColor:'#0065F5',backgroundImage:'linear-gradient(110deg, #078DFF, #0050E8)',flexDirection:'row',alignItems:'center',justifyContent:'center',gap:9},
  confirmText:{fontSize:15,lineHeight:22,fontWeight:'700',color:'#FFFFFF'},clear:{minHeight:40,alignItems:'center',justifyContent:'center'},clearText:{fontSize:12,color:'#0065F5'},
});
