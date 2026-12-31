import {Image} from 'react-native';
import {complaintStyles as s} from './complaint-styles';

export function ComplaintMedia({uri,video,name}:{uri:string;video:boolean;name:string}){
  return video?<video src={uri} aria-label={name} controls playsInline preload="metadata" style={{width:'100%',height:'100%',objectFit:'cover'}}/>
    :<Image source={{uri}} accessibilityLabel={name} resizeMode="cover" style={s.previewImage}/>;
}
