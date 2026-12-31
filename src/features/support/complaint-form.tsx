import {useEffect,useId,useRef,useState,type ComponentRef} from 'react';
import {ActivityIndicator,Pressable,ScrollView,TextInput,View} from 'react-native';
import {getDocumentAsync,type DocumentPickerAsset} from 'expo-document-picker';
import {AppIcon,type AppIconName} from '@/components/brand/app-icon';
import {ThemedText as Text} from '@/components/themed-text';
import {useAnchoredOverlay} from '@/components/brand/anchored-overlay';
import {complaintContentLimit,complaintTopics,tripHelpTopics,prepareComplaint,prepareTripHelp,validateComplaintAttachments,type ComplaintTopic,type TripHelpTopic,type TripRequestMode} from './complaint-model';
import {ComplaintMedia} from './complaint-media';
import {complaintStyles as s} from './complaint-styles';
import {useCustomerServiceRequest} from './use-customer-service-request';

const topicColors=['#0085FF','#EDAA13','#F15B50','#0784F4','#18B58B','#E4A117','#168AF3','#586B8D'];
const requestLabels={
  complaint:{subject:'Chủ đề khiếu nại',menu:'Danh sách chủ đề khiếu nại',placeholder:'Chọn chủ đề khiếu nại',required:'Vui lòng chọn chủ đề khiếu nại.',content:'Nội dung khiếu nại',message:'Nhập chi tiết vấn đề bạn gặp phải...\n(Ví dụ: thời gian, địa điểm, diễn biến, ảnh hưởng,...)',send:'Gửi khiếu nại'},
  support:{subject:'Chủ đề hỗ trợ',menu:'Danh sách chủ đề hỗ trợ',placeholder:'Chọn chủ đề cần hỗ trợ',required:'Vui lòng chọn chủ đề cần hỗ trợ.',content:'Nội dung cần hỗ trợ',message:'Bạn cần YMo hỗ trợ điều gì?\n(Ví dụ: mã chuyến đi, thời gian, thông tin cần tra cứu,...)',send:'Gửi yêu cầu hỗ trợ'},
} as const;
export function ComplaintForm({onClose,mode='complaint',tripId=null,onBusyChange}:{onClose:()=>void;mode?:TripRequestMode;tripId?:string|null;onBusyChange?:(busy:boolean)=>void}){
  const labels=requestLabels[mode],topics=mode==='support'?tripHelpTopics:complaintTopics;
  const [topic,setTopic]=useState<ComplaintTopic|TripHelpTopic|null>(null),[expanded,setExpanded]=useState(false),[text,setText]=useState('');
  const [files,setFiles]=useState<DocumentPickerAsset[]>([]),[fileError,setFileError]=useState(''),[submitted,setSubmitted]=useState(false),[focused,setFocused]=useState(false),[picking,setPicking]=useState(false);
  const mounted=useRef(true),urls=useRef(new Set<string>());
  const sending=useCustomerServiceRequest(),sendGuard=useRef(false),locked=sending.busy||sending.uncertain||!!sending.receipt;
  const overlay=useAnchoredOverlay(),menuId=useId(),anchor=useRef<ComponentRef<typeof View>>(null);
  useEffect(()=>{mounted.current=true;const localUrls=urls.current;return()=>{mounted.current=false;for(const uri of localUrls)URL.revokeObjectURL(uri);localUrls.clear();};},[]);
  const selected=topics.find(item=>item.id===topic),limit=complaintContentLimit;
  useEffect(()=>{
    if(!expanded||locked){overlay.hide(menuId);return;}
    overlay.claim(menuId);
    overlay.show({id:menuId,anchor,render:maxHeight=><ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" accessibilityRole="radiogroup" accessibilityLabel={labels.menu} style={[s.options,{maxHeight}]}>
      {topics.map((item,index)=><Pressable key={item.id} disabled={locked} accessibilityRole="radio" accessibilityState={{checked:topic===item.id}} aria-checked={topic===item.id} onPress={()=>{setTopic(item.id);setExpanded(false);}} style={({hovered,pressed})=>[s.option,hovered&&s.optionHovered,topic===item.id&&s.optionSelected,pressed&&s.pressed]}>
        <AppIcon name={item.icon as AppIconName} size={17} color={topicColors[index]}/><Text style={s.optionText}>{item.label}</Text><View style={s.optionCheck}>{topic===item.id&&<AppIcon name="check" size={16} color="#0074FF"/>}</View>
      </Pressable>)}
    </ScrollView>});
    return()=>overlay.hide(menuId);
  },[expanded,menuId,overlay,topic,topics,labels.menu,locked]);
  let valid=false;try{(mode==='support'?prepareTripHelp:prepareComplaint)(topic,text);valid=true;}catch{}
  async function pickFiles(){
    if(picking||locked)return;
    setPicking(true);setFileError('');
    let pendingAssets:DocumentPickerAsset[]=[];
    try{
      const result=await getDocumentAsync({type:['image/jpeg','image/png','video/mp4'],multiple:true,copyToCacheDirectory:true,base64:false});
      if(result.canceled)return;
      pendingAssets=result.assets;
      if(!mounted.current)return;
      validateComplaintAttachments([...files,...result.assets]);
      for(const asset of pendingAssets)if(asset.uri.startsWith('blob:'))urls.current.add(asset.uri);
      const added=pendingAssets;
      setFiles(previous=>[...previous,...added]);pendingAssets=[];
    }catch(error){if(mounted.current)setFileError(error instanceof Error?error.message:'Không chọn được tệp. Vui lòng thử lại.');}
    finally{for(const asset of pendingAssets)if(asset.uri.startsWith('blob:'))URL.revokeObjectURL(asset.uri);if(mounted.current)setPicking(false);}
  }
  function removeFile(index:number){
    const file=files[index];if(file&&urls.current.delete(file.uri))URL.revokeObjectURL(file.uri);
    setFiles(previous=>previous.filter((_,i)=>i!==index));setFileError('');
  }
  async function send(){
    setSubmitted(true);setExpanded(false);
    if(!valid||!topic||picking||sending.busy||sending.receipt||sendGuard.current)return;
    sendGuard.current=true;onBusyChange?.(true);
    try{await sending.submit({requestType:mode,tripId,topic,content:text,files});}
    finally{sendGuard.current=false;if(mounted.current)onBusyChange?.(false);}
  }
  return <View style={s.field}>
    <View style={s.field}>
      <View style={s.labelRow}><AppIcon name="ticket" size={18} color="#0074FF"/><Text style={s.label}>{labels.subject} <Text style={s.required}>*</Text></Text></View>
      <View ref={anchor} collapsable={false}><Pressable accessibilityRole="button" disabled={locked} accessibilityLabel={labels.subject} accessibilityState={{expanded,disabled:locked}} aria-expanded={expanded} onPress={()=>setExpanded(!expanded)} style={[s.select,expanded&&s.selectedField,submitted&&!topic&&s.invalid]}>
        {selected&&<AppIcon name={selected.icon} size={17} color="#0074FF"/>}<Text style={[s.selectionText,!selected&&s.placeholder]}>{selected?.label??labels.placeholder}</Text><View style={{transform:[{rotate:expanded?'270deg':'90deg'}]}}><AppIcon name="chevron" size={16} color="#627493"/></View>
      </Pressable></View>
      {submitted&&!topic&&<Text accessibilityRole="alert" style={s.error}>{labels.required}</Text>}
    </View>
    <View style={[s.field,{marginTop:12}]}>
      <View style={s.labelRow}><AppIcon name="document" size={18} color="#0074FF"/><Text style={s.label}>{labels.content} <Text style={s.required}>*</Text></Text></View>
      <View style={[s.inputWrap,focused&&s.selectedField,submitted&&!valid&&topic!==null&&s.invalid]}>
        <TextInput multiline editable={!locked} accessibilityLabel={labels.content} placeholder={labels.message} placeholderTextColor="#7B88A0" value={text} onChangeText={setText} maxLength={limit} onFocus={()=>{setFocused(true);setExpanded(false);}} onBlur={()=>setFocused(false)} style={s.input}/>
        <Text style={s.counter}>{text.length.toLocaleString('vi-VN')}/{limit.toLocaleString('vi-VN')}</Text>
      </View>
      {submitted&&topic&&!valid&&<Text accessibilityRole="alert" style={s.error}>Nhập từ 5 đến {limit} ký tự hợp lệ.</Text>}
    </View>
    <View style={[s.field,{marginTop:12}]}>
      <View style={s.labelRow}><AppIcon name="attachment" size={18} color="#0074FF"/><Text style={s.label}>Tệp đính kèm <Text style={s.optional}>(không bắt buộc)</Text></Text></View>
      <View style={s.attachments}>
        {files.length<3&&!sending.receipt&&<Pressable accessibilityRole="button" accessibilityLabel="Thêm ảnh hoặc video" disabled={picking||locked} onPress={()=>void pickFiles()} style={({pressed})=>[s.addFile,(picking||locked)&&s.disabled,pressed&&s.pressed]}>
          <AppIcon name="upload" size={27} color="#1485FF"/><Text style={s.addLabel}>{picking?'Đang chọn tệp…':'Thêm ảnh / video'}</Text><Text style={s.fileHelp}>Hỗ trợ: JPG, PNG, MP4 (tối đa 10 MB/tệp)</Text>
        </Pressable>}
        {files.map((file,index)=><View key={`${file.uri}-${index}`} style={s.preview}>
          <View style={s.previewMedia}><ComplaintMedia uri={file.uri} video={file.mimeType==='video/mp4'} name={file.name}/></View><Text numberOfLines={1} style={s.previewName}>{file.name}</Text>
          {!locked&&<Pressable accessibilityRole="button" accessibilityLabel={`Xóa tệp ${file.name}`} hitSlop={4} onPress={()=>removeFile(index)} style={s.remove}><AppIcon name="close" size={15} color="#FFFFFF"/></Pressable>}
        </View>)}
      </View>
      {!!fileError&&<Text accessibilityRole="alert" style={s.error}>{fileError}</Text>}
    </View>
    {!!sending.message&&<View accessibilityRole="alert" style={[s.notice,{marginTop:12}]}><Text style={s.error}>{sending.message}</Text></View>}
    {sending.receipt&&<View accessibilityRole="status" accessibilityLiveRegion="polite" style={[s.notice,{marginTop:12}]}><Text style={s.label}>{mode==='support'?'Đã gửi yêu cầu hỗ trợ thành công.':'Đã gửi khiếu nại thành công.'}</Text><Text selectable style={s.message}>Mã yêu cầu: {sending.receipt.id}</Text><Text style={s.message}>YMo đã tiếp nhận yêu cầu và sẽ kiểm tra thông tin của bạn.</Text></View>}
    <View style={[s.footer,{marginTop:18}]}>
      <Pressable accessibilityRole="button" disabled={sending.busy} onPress={onClose} style={({pressed})=>[s.button,s.cancel,sending.busy&&s.disabled,pressed&&s.pressed]}><Text style={[s.buttonText,s.cancelText]}>{sending.receipt?'Đóng':'Hủy'}</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={labels.send} accessibilityState={{busy:sending.busy,disabled:sending.busy||picking||!!sending.receipt}} disabled={sending.busy||picking||!!sending.receipt} onPress={()=>void send()} style={({pressed})=>[s.button,s.send,(sending.busy||!!sending.receipt)&&s.disabled,pressed&&s.pressed]}>{sending.busy?<ActivityIndicator size="small" color="#FFFFFF"/>:<AppIcon name="send" size={19} color="#FFFFFF"/>}<Text style={s.buttonText}>{sending.busy?'Đang gửi…':sending.receipt?'Đã gửi':sending.uncertain?'Gửi lại yêu cầu':labels.send}</Text></Pressable>
    </View>
  </View>;
}
