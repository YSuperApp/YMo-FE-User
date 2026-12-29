import {useState} from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {AppIcon} from '@/components/brand/app-icon';
import {ThemedText} from '@/components/themed-text';
import {pickupTimeFields} from './booking-schedule-model';

export function ScheduleDateDropdown({value, onSelect}: {value: string; onSelect: (date: string) => void}) {
  const [day, month, year] = value.split('/').map(Number);
  const [page, setPage] = useState(() => new Date(year, month - 1, 1));
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const offset = (new Date(page.getFullYear(), page.getMonth(), 1).getDay() + 6) % 7;
  const count = new Date(page.getFullYear(), page.getMonth() + 1, 0).getDate();
  const previousDisabled = page.getFullYear() * 12 + page.getMonth() <= today.getFullYear() * 12 + today.getMonth();
  function move(by: number) {setPage(new Date(page.getFullYear(), page.getMonth() + by, 1));}
  return <View nativeID="ymo-schedule-date-dropdown" style={s.dropdown}>
    <View style={s.month}>
      <Pressable accessibilityRole="button" accessibilityLabel="Tháng trước" disabled={previousDisabled} onPress={() => move(-1)} style={[s.navigation, previousDisabled && s.disabled]}><AppIcon name="back" size={18} color="#385272" /></Pressable>
      <ThemedText style={s.monthText}>Tháng {page.getMonth() + 1}, {page.getFullYear()}</ThemedText>
      <Pressable accessibilityRole="button" accessibilityLabel="Tháng sau" onPress={() => move(1)} style={s.navigation}><AppIcon name="forward" size={18} color="#385272" /></Pressable>
    </View>
    <View style={s.grid}>{['T2','T3','T4','T5','T6','T7','CN'].map(label => <View key={label} style={s.cell}><ThemedText style={s.weekday}>{label}</ThemedText></View>)}</View>
    <View style={s.grid}>{Array.from({length: offset + count}, (_, index) => {
      const number = index - offset + 1;
      if (number < 1) return <View key={index} style={s.cell} />;
      const date = new Date(page.getFullYear(), page.getMonth(), number);
      const disabled = date < today;
      const selected = number === day && page.getMonth() === month - 1 && page.getFullYear() === year;
      const label = pickupTimeFields(date.toISOString()).date;
      return <Pressable key={index} accessibilityRole="button" accessibilityLabel={`Ngày ${label}`} accessibilityState={{selected, disabled}} disabled={disabled}
        onPress={() => onSelect(label)} style={[s.cell, selected && s.selected, disabled && s.disabled]}>
        <ThemedText style={[s.day, selected && s.selectedText]}>{number}</ThemedText>
      </Pressable>;
    })}</View>
  </View>;
}

export function ScheduleTimeDropdown({value, onSelect}: {value: string; onSelect: (time: string) => void}) {
  const [hour, minute] = value.split(':');
  return <View nativeID="ymo-schedule-time-dropdown" style={[s.dropdown, s.time]}>
    {[{label:'Giờ', count:24, value:hour}, {label:'Phút', count:60, value:minute}].map((column, index) => <View key={column.label} style={s.column}>
      <ThemedText style={s.columnTitle}>{column.label}</ThemedText>
      <ScrollView nestedScrollEnabled style={s.timeScroll} contentOffset={{x:0,y:Math.max(0,Number(column.value) - 1) * 32}}>
        {Array.from({length:column.count}, (_, number) => {
          const label = String(number).padStart(2,'0');
          const selected = label === column.value;
          return <Pressable key={label} accessibilityRole="button" accessibilityLabel={`${column.label} ${label}`} accessibilityState={{selected}}
            onPress={() => onSelect(index === 0 ? `${label}:${minute}` : `${hour}:${label}`)} style={[s.timeOption, selected && s.selected]}>
            <ThemedText style={[s.day, selected && s.selectedText]}>{label}</ThemedText>
          </Pressable>;
        })}
      </ScrollView>
    </View>)}
  </View>;
}

const s = StyleSheet.create({
  dropdown:{padding:8,borderWidth:1,borderColor:'#D6E3F6',borderRadius:12,backgroundColor:'#FFFFFF',boxShadow:'0 8px 24px #16396B24'},
  month:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:4},
  navigation:{width:30,height:30,alignItems:'center',justifyContent:'center'},monthText:{fontSize:12,fontWeight:'700',color:'#182C4E'},
  grid:{flexDirection:'row',flexWrap:'wrap'},cell:{width:'14.285714%',height:30,alignItems:'center',justifyContent:'center',borderRadius:8},
  weekday:{fontSize:10,color:'#718098',lineHeight:16},day:{fontSize:12,color:'#253B5B',lineHeight:18},
  selected:{backgroundColor:'#0878F9'},selectedText:{color:'#FFFFFF',fontWeight:'700'},disabled:{opacity:0.3},
  time:{flexDirection:'row',gap:8},column:{flex:1,gap:4},columnTitle:{fontSize:11,fontWeight:'700',textAlign:'center',color:'#5A6F8C'},
  timeScroll:{height:128},timeOption:{height:32,alignItems:'center',justifyContent:'center',borderRadius:7},
});
