import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import * as Location from 'expo-location';
import { ActionButton } from '@/components/brand/action-button';
import { AppIcon } from '@/components/brand/app-icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Permission = 'unknown' | 'granted' | 'denied' | 'undetermined' | 'unavailable';
const labels: Record<Permission,string> = {unknown:'Chưa kiểm tra',granted:'Đã cấp quyền',denied:'Chưa được cấp quyền',undetermined:'Chưa chọn quyền',unavailable:'Không đọc được quyền trên thiết bị này'};

export function PrivacyPanel({hostManaged=false}:{hostManaged?:boolean}) {
  const theme=useTheme(), [permission,setPermission]=useState<Permission>('unknown'), [busy,setBusy]=useState(false);
  const active=useRef(false), pending=useRef(false);
  useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
  async function check() {
    if(pending.current)return;
    pending.current=true;setBusy(true);
    try {
      // Reading permission status only — never request coordinates or trigger a permission prompt here.
      const result=await Location.getForegroundPermissionsAsync();
      if(active.current)setPermission(result.granted?'granted':result.status==='denied'?'denied':'undetermined');
    } catch {if(active.current)setPermission('unavailable');}
    finally {pending.current=false;if(active.current)setBusy(false);}
  }
  return <View style={styles.section}>
    <ThemedText type="subtitle" accessibilityRole="header" aria-level={2}>Quyền riêng tư &amp; vị trí</ThemedText>
    <View style={styles.status}><AppIcon name="location" color={theme.primary}/><ThemedText type="smallBold">Quyền vị trí</ThemedText></View>
    <ThemedText type="small" accessibilityLiveRegion="polite">{labels[permission]}</ThemedText>
    <ActionButton variant="secondary" label="Kiểm tra quyền vị trí" busy={busy} onPress={()=>void check()}/>
    <ThemedText type="small" themeColor="textSecondary">
      {Platform.OS==='web'?'Đổi quyền vị trí trong cài đặt trang web của trình duyệt.':'Đổi quyền vị trí trong Cài đặt thiết bị, mục ứng dụng YMo.'} YMo chỉ cần quyền khi bạn chủ động lấy vị trí để đặt xe; bạn vẫn có thể nhập địa chỉ thủ công.
    </ThemedText>
    <ThemedText type="small" themeColor="textSecondary">{hostManaged?'Quản lý và cập nhật thông tin hồ sơ tại YSuperApp.':'Tên hiển thị có thể xóa tại mục Hồ sơ.'} Đăng xuất sẽ kết thúc phiên hiện tại và xóa dữ liệu phiên trên ứng dụng; lịch sử chuyến đi vẫn thuộc tài khoản của bạn.</ThemedText>
  </View>;
}
const styles=StyleSheet.create({section:{gap:Spacing.three},status:{flexDirection:'row',alignItems:'center',gap:Spacing.two}});
