import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { ActionButton } from '@/components/brand/action-button';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useSession } from './session-provider';
const reasons = { none: '', expired: 'Phiên đăng nhập đã hết hạn. Vui lòng kết nối lại.',
  denied: 'Thông tin tài khoản thử nghiệm không hợp lệ.', unavailable: 'Phiên thử nghiệm chưa được bật trên dịch vụ.',
  connection: 'Không thể xác nhận phiên. Bạn đang tiếp tục với tư cách khách.', 'logged-out': 'Bạn đã trở về chế độ khách.' };
export function SessionPanel() {
  const theme = useTheme(), { state, login, logout } = useSession();
  const [expanded, setExpanded] = useState(false), [account, setAccount] = useState(''), [secret, setSecret] = useState('');
  const busy = state.status === 'signing-in' || state.status === 'validating';
  // This build switch only controls visibility. Backend Development + Enabled gates always enforce access.
  const showDev = __DEV__ || process.env.EXPO_PUBLIC_ENABLE_DEV_SESSION === 'true';
  const inputStyle = [styles.input, { color: theme.text, backgroundColor: theme.surface, borderColor: theme.border }];
  return <View style={[styles.panel, { borderColor: theme.border }]}>
    <ThemedText accessibilityRole="header" aria-level={2} type="smallBold">{state.status === 'active' ? (state.mode === 'superapp' ? 'Phiên YSuperApp đang hoạt động' : 'Phiên thử nghiệm đang hoạt động') : busy ? 'Đang xác nhận phiên đăng nhập' : 'Bạn đang ở chế độ khách'}</ThemedText>
    <ThemedText type="small" themeColor="textSecondary">{state.status === 'active' ? (state.mode === 'superapp' ? 'Phiên được quản lý bởi YSuperApp.' : 'Phiên có thời hạn ngắn và chỉ dùng cho kiểm thử.') : 'Bạn có thể xem thông tin dịch vụ. Đặt chuyến cần phiên được xác thực.'}</ThemedText>
    {!!state.reason && state.reason !== 'none' && <ThemedText accessibilityLiveRegion="polite" type="small">{reasons[state.reason]}</ThemedText>}
    {state.status === 'active' || state.status === 'validating' ?
      <ActionButton variant="secondary" label={state.mode === 'superapp' ? 'Đăng xuất khỏi YMo' : 'Kết thúc phiên thử nghiệm'} busy={busy} onPress={() => { setAccount(''); setSecret(''); setExpanded(false); void logout(); }} /> :
      showDev && <>
        <ActionButton variant="secondary" label={expanded ? 'Ẩn phiên thử nghiệm' : 'Dùng tài khoản thử nghiệm'} disabled={busy}
          accessibilityState={{ expanded }} onPress={() => { setExpanded(!expanded); setSecret(''); }} />
        {expanded && <View style={styles.form}>
          <ThemedText type="small">Tài khoản thử nghiệm</ThemedText>
          <TextInput accessibilityLabel="Tài khoản thử nghiệm" value={account} onChangeText={setAccount} autoCapitalize="none" autoCorrect={false} maxLength={48} editable={!busy} style={inputStyle} />
          <ThemedText type="small">Mật khẩu thử nghiệm</ThemedText>
          <TextInput accessibilityLabel="Mật khẩu thử nghiệm" value={secret} onChangeText={setSecret} secureTextEntry autoCapitalize="none" autoCorrect={false} maxLength={72} editable={!busy} style={inputStyle} />
          <ActionButton label="Kết nối phiên thử nghiệm" busy={busy} disabled={!account || !secret} onPress={() => {
            const password = secret; const alias = account; setSecret(''); setAccount(''); void login(alias, password);
          }} />
        </View>}
      </>}
  </View>;
}
const styles = StyleSheet.create({ panel: { borderTopWidth: 1, paddingTop: Spacing.four, gap: Spacing.three },
  form: { gap: Spacing.two }, input: { minHeight: 48, borderWidth: 1, borderRadius: Radius.control,
    paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16 } });
