import {useEffect,useRef,useState,type ComponentRef} from 'react';
import {Modal,Platform,Pressable,StyleSheet,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {HistoryIcon} from './history-icon';
import {ThemedText as Text} from '@/components/themed-text';
import {historyColors as c} from './history-colors';
import type {HistoryFilter} from './history-model';
const options=[{value:'all',label:'Tất cả'},{value:'completed',label:'Hoàn thành'},{value:'cancelled',label:'Đã hủy'}] as const;

export function HistoryStatusFilter({value,onChange}:{value:HistoryFilter['status'];onChange:(value:HistoryFilter['status'])=>void}){
  const [open,setOpen]=useState(false),selected=useRef<ComponentRef<typeof View>>(null);
  const trigger=useRef<ComponentRef<typeof View>>(null),[top,setTop]=useState(66);
  function show(){if(trigger.current)trigger.current.measureInWindow((_x,y,_width,height)=>{setTop(y+height+6);setOpen(true);});else setOpen(true);}
  useEffect(()=>{
    if(!open||Platform.OS!=='web')return;
    const key=(event:KeyboardEvent)=>{if(event.key==='Escape')setOpen(false);};
    document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);
  },[open]);
  return <>
    <Pressable ref={trigger} accessibilityRole="button" accessibilityLabel={'Lọc chuyến đi: '+options.find(option=>option.value===value)?.label} aria-expanded={open} accessibilityState={{expanded:open}} hitSlop={4} onPress={show} style={({pressed})=>[s.button,value!=='all'&&s.active,{opacity:pressed?0.65:1}]}><HistoryIcon name="sort" size={23} color={c.primary}/></Pressable>
    <Modal transparent visible={open} animationType={Platform.OS==='web'?'none':'fade'} statusBarTranslucent onRequestClose={()=>setOpen(false)} onShow={()=>selected.current?.focus()}>
      <View style={s.backdrop}>
        <Pressable accessible={false} focusable={false} style={StyleSheet.absoluteFill} onPress={()=>setOpen(false)}/>
        <SafeAreaView edges={['top','left','right']} pointerEvents="box-none" style={{flex:1}}>
          <View pointerEvents="box-none" style={[s.anchor,{paddingTop:top}]}>
            <View role="dialog" aria-modal accessibilityViewIsModal accessibilityLabel="Lọc chuyến đi" style={s.menu}>
              <Text accessibilityRole="header" style={s.heading}>Trạng thái chuyến đi</Text>
              <View accessibilityRole="radiogroup" accessibilityLabel="Trạng thái chuyến đi">{options.map(option=><Pressable key={option.value} ref={value===option.value?selected:undefined} accessibilityRole="radio" aria-checked={value===option.value} accessibilityState={{checked:value===option.value}} onPress={()=>{onChange(option.value);setOpen(false);}} style={({pressed})=>[s.option,value===option.value&&s.selectedOption,{opacity:pressed?0.65:1}]}><Text style={[s.label,value===option.value&&s.selectedLabel]}>{option.label}</Text><View style={[s.radio,value===option.value&&s.selectedRadio]}>{value===option.value&&<View style={s.radioDot}/>}</View></Pressable>)}</View>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  </>;
}
const s=StyleSheet.create({
  button:{width:40,height:36,borderWidth:1.3,borderColor:c.primary,borderRadius:10,alignItems:'center',justifyContent:'center'},active:{backgroundColor:'#D9EAFF'},backdrop:{flex:1,backgroundColor:'#111D3412'},
  anchor:{width:'100%',maxWidth:600,alignSelf:'center',paddingTop:66,paddingRight:64,alignItems:'flex-end'},menu:{width:196,padding:6,borderRadius:16,borderWidth:1,borderColor:'#E4EAF3',backgroundColor:c.surface,boxShadow:'0 6px 24px #12284A24'},
  heading:{paddingHorizontal:10,paddingTop:8,paddingBottom:6,color:'#687184',fontSize:12,lineHeight:18,fontWeight:'600'},option:{minHeight:46,paddingHorizontal:10,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:16,borderRadius:10},selectedOption:{backgroundColor:c.primarySoft},
  label:{color:c.ink,fontSize:14,lineHeight:22},selectedLabel:{color:c.primary,fontWeight:'700'},radio:{width:16,height:16,borderRadius:8,borderWidth:1.5,borderColor:'#A4ADBC',alignItems:'center',justifyContent:'center'},selectedRadio:{borderColor:c.primary},radioDot:{width:7,height:7,borderRadius:4,backgroundColor:c.primary},
});
