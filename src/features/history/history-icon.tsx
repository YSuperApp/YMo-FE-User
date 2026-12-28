import {Image} from 'expo-image';
import {historyColors as c} from './history-colors';
const sources={
  sort:require('@/assets/history/sort.svg'),calendar:require('@/assets/history/calendar.svg'),
  arrow:require('@/assets/history/arrow.svg'),close:require('@/assets/history/close.svg'),
  pin:require('@/assets/history/pin.svg'),creditCard:require('@/assets/history/credit-card.svg'),
  car:require('@/assets/history/car-side.svg'),
} as const;
export function HistoryIcon({name,size=24,color=c.ink}:{name:keyof typeof sources;size?:number;color?:string}){
  return <Image source={sources[name]} tintColor={color} contentFit="contain" style={{width:size,height:size}} accessible={false}/>;
}
