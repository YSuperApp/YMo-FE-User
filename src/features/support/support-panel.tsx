import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { ActionButton } from '@/components/brand/action-button';
import { RadioOption } from '@/components/brand/radio-option';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { useSession } from '../session/session-provider';
import { normalizeSupportMessage, supportCategories, supportCategoryLabel, type SupportCategory } from './support-model';
import { useSupport } from './use-support';

export function SupportPanel({trip}: {trip?:{id:string;tripCode:string}}) {
  const {state}=useSession();
  return <View style={styles.section}>
    <ThemedText accessibilityRole="header" aria-level={2} testID="ymo-account-panel-title" type="subtitle">Trợ giúp &amp; phản hồi</ThemedText>
    <ThemedText type="smallBold">Hủy chuyến đi</ThemedText>
    <ThemedText type="small">Bạn có thể yêu cầu hủy từ màn hình chuyến trước khi chuyến bắt đầu. YMo kiểm tra trạng thái thực tế trên máy chủ. Nếu chuyến đã bắt đầu hoặc kết thúc, hãy gửi phản hồi thay vì hủy.</ThemedText>
    <ThemedText type="smallBold">Thanh toán và biên nhận</ThemedText>
    <ThemedText type="small">DEV chỉ hỗ trợ tiền mặt. Xem trạng thái thanh toán và biên nhận trong chi tiết chuyến. Việc gửi phản hồi không tự động hoàn tiền hay thay đổi chuyến.</ThemedText>
    {state.status==='active'?<SupportForm key={JSON.stringify([state.identity,state.expiresAt,trip?.id])} trip={trip}/>:
      <ThemedText type="small" themeColor="textSecondary">Đăng nhập tài khoản thử nghiệm tại mục Tài khoản để gửi và xem các phản hồi của bạn.</ThemedText>}
  </View>;
}
function SupportForm({trip}:{trip?:{id:string;tripCode:string}}){
  const theme=useTheme(),support=useSupport(trip?.id??null);
  const [category,setCategory]=useState<SupportCategory>(trip?'trip':'feedback'),[text,setText]=useState('');
  let valid=false;try{normalizeSupportMessage(text);valid=true;}catch{}
  const locked=support.busy||support.uncertain;
  return <View style={[styles.section,{borderTopWidth:1,borderColor:theme.border,paddingTop:12}]}>
    {trip&&<ThemedText type="smallBold">Chuyến liên quan: {trip.tripCode}</ThemedText>}
    <ThemedText type="small" themeColor="textSecondary">Phản hồi được lưu vào hệ thống DEV cùng tài khoản{trip?' và mã chuyến':''}. Không nhập mật khẩu, token, thông tin thẻ, số điện thoại hoặc địa chỉ riêng. Chưa có cam kết thời gian xử lý.</ThemedText>
    {support.receipt?<View style={styles.section}>
      <ThemedText accessibilityLiveRegion="polite" style={{fontWeight:'700'}}>Đã lưu phản hồi vào DEV.</ThemedText>
      <ThemedText type="small" selectable>Mã phản hồi: {support.receipt.requestId}</ThemedText>
      <ActionButton label="Soạn phản hồi mới" variant="secondary" onPress={()=>{setText('');support.newReport();}}/>
    </View>:<>
      <ThemedText type="smallBold">Chủ đề</ThemedText>
      <View accessibilityRole="radiogroup" style={styles.section}>
        {supportCategories.map(c=><RadioOption key={c.id} checked={category===c.id} disabled={locked} onSelect={()=>setCategory(c.id)}
          style={[styles.option,{borderColor:category===c.id?theme.primary:theme.border}]}>
          <ThemedText style={{color:category===c.id?theme.primary:theme.text,fontWeight:category===c.id?'700':'400'}}>{c.label}</ThemedText>
        </RadioOption>)}
      </View>
      <TextInput multiline accessibilityLabel="Nội dung phản hồi" placeholder="Mô tả vấn đề (5–1.000 ký tự)" placeholderTextColor={theme.textSecondary}
        value={text} onChangeText={setText} maxLength={1000} editable={!locked} style={[styles.input,{borderColor:theme.border,color:theme.text}]}/>
      <ThemedText type="small" themeColor="textSecondary">{text.length}/1.000</ThemedText>
      <ActionButton label={support.uncertain?'Gửi lại cùng mã':'Gửi phản hồi'} disabled={!support.ready||!valid} busy={support.busy} onPress={()=>void support.submit(category,text)}/>
    </>}
    {!!support.message&&<ThemedText type="small" accessibilityLiveRegion="polite">{support.message}</ThemedText>}
    <ThemedText type="smallBold">Phản hồi đã lưu gần đây (tối đa 20)</ThemedText>
    {support.ready&&!support.receipts.length&&<ThemedText type="small" themeColor="textSecondary">Chưa có phản hồi.</ThemedText>}
    {support.receipts.map(r=><View key={r.requestId} style={[styles.option,{borderColor:theme.border}]}>
      <ThemedText type="smallBold">{supportCategoryLabel(r.category)}</ThemedText>
      <ThemedText type="small">{new Date(r.createdAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</ThemedText>
      <ThemedText type="small" selectable>{r.requestId}</ThemedText>
    </View>)}
    <ActionButton label="Kiểm tra phản hồi đã lưu" variant="secondary" disabled={support.busy} onPress={()=>void support.refresh()}/>
  </View>;
}
const styles=StyleSheet.create({section:{gap:10},option:{borderWidth:1,borderRadius:12,padding:12,minHeight:44,justifyContent:'center',gap:4},
 input:{borderWidth:1,borderRadius:12,minHeight:100,padding:12,fontSize:16,textAlignVertical:'top'}});
