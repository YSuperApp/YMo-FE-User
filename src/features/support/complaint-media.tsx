import {Image,View} from 'react-native';
import {AppIcon} from '@/components/brand/app-icon';
import {complaintStyles as s} from './complaint-styles';

export function ComplaintMedia({uri,video,name}:{uri:string;video:boolean;name:string}){
  return video?<View style={s.previewMedia} accessibilityLabel={name}><AppIcon name="car" size={30} color="#4A83BE"/><AppIcon name="forward" size={22} color="#0065FF"/></View>
    :<Image source={{uri}} accessibilityLabel={name} resizeMode="cover" style={s.previewImage}/>;
}
