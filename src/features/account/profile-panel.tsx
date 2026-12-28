import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { ActionButton } from '@/components/brand/action-button';
import { FeedbackState } from '@/components/brand/feedback-state';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ApiError } from '@/services/api/errors';
import { useSession } from '../session/session-provider';
import { createProfileClient, NAME_LIMIT, normalizeDisplayName, type CustomerProfile } from './profile-client';

const invalid = 'Nhập tên hiển thị hợp lệ, tối đa 80 ký tự (chữ, số, khoảng trắng, dấu chấm, nháy hoặc gạch nối).';
export function ProfilePanel() {
  const theme = useTheme(), { request } = useSession();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [name, setName] = useState(''), [message, setMessage] = useState('');
  const [busy, setBusy] = useState<'read' | 'write' | null>('read'), [failed, setFailed] = useState(false);
  const scope = useRef<AbortController | null>(null);
  const start = useCallback(() => { scope.current?.abort(); const next = new AbortController(); scope.current = next; return next; }, []);
  const load = useCallback(async () => {
    const controller = start();
    setBusy('read'); setFailed(false); setMessage('');
    try {
      const data = await createProfileClient(request).read(controller.signal);
      if (!controller.signal.aborted) {setProfile(data); setName(data.displayName ?? '');}
    } catch (error) {
      if (!controller.signal.aborted) {
        setProfile(null); setName(''); setFailed(true);
        setMessage(error instanceof ApiError && error.status === 503 ? 'Hồ sơ chưa được bật trên môi trường này.' : 'Không tải được hồ sơ. Vui lòng thử lại.');
      }
    } finally { if (!controller.signal.aborted) setBusy(null); }
  }, [request, start]);
  useEffect(() => { const timer=setTimeout(()=>void load(),0); return () => {clearTimeout(timer);scope.current?.abort();}; }, [load]);
  const save = async (value: string | null) => {
    if (busy || !profile) return;
    let normalized: string | null;
    try { normalized = normalizeDisplayName(value); }
    catch { setMessage(invalid); return; }
    const controller = start(); setBusy('write'); setMessage('');
    try {
      const saved = await createProfileClient(request).update(normalized, controller.signal);
      if (!controller.signal.aborted) {setProfile(saved); setName(saved.displayName ?? ''); setMessage(normalized === null ? 'Đã xóa tên hiển thị.' : 'Đã lưu tên hiển thị.');}
    } catch (error) {
      if (!controller.signal.aborted) {
        setMessage(error instanceof ApiError && error.status === 400 ? invalid :
          'Chưa xác nhận được thay đổi. Tải lại hồ sơ để kiểm tra trước khi lưu lại.');
      }
    } finally { if (!controller.signal.aborted) setBusy(null); }
  };
  return <View style={styles.section}>
    <ThemedText accessibilityRole="header" aria-level={2} testID="ymo-account-panel-title" type="subtitle">Hồ sơ YMo</ThemedText>
    {busy === 'read' ? <FeedbackState kind="loading" title="Đang tải hồ sơ" description="Vui lòng chờ trong giây lát."/> :
      failed ? <FeedbackState kind="error" title="Chưa tải được hồ sơ" description={message} actionLabel="Thử lại" onAction={() => void load()}/> :
      profile && <>
        <ThemedText type="small" themeColor="textSecondary">Tên hiển thị chỉ dùng trong hồ sơ YMo. Đây không phải tên đăng nhập.</ThemedText>
        <ThemedText type="smallBold">Tên hiển thị</ThemedText>
        <TextInput accessibilityLabel="Tên hiển thị" value={name} autoCapitalize="words" autoCorrect={false}
          placeholder="Nhập tên bạn muốn hiển thị" placeholderTextColor={theme.textSecondary} maxLength={NAME_LIMIT}
          editable={busy === null} onChangeText={value => {setName(value);setMessage('');}}
          style={[styles.input,{borderColor:theme.border,backgroundColor:theme.surface,color:theme.text}]}/>
        <ActionButton label="Lưu thay đổi" busy={busy === 'write'} disabled={!name.trim() || name === (profile.displayName ?? '')}
          onPress={() => void save(name)}/>
        {profile.displayName !== null && <ActionButton variant="secondary" label="Xóa tên hiển thị" disabled={busy !== null} onPress={() => void save(null)}/>}
        {!!message && <ThemedText type="small" accessibilityLiveRegion="polite">{message}</ThemedText>}
        <ActionButton variant="secondary" label="Tải lại hồ sơ" disabled={busy !== null} onPress={() => void load()}/>
      </>}
  </View>;
}
const styles=StyleSheet.create({section:{gap:Spacing.three},input:{minHeight:48,borderWidth:1,borderRadius:Radius.control,paddingHorizontal:Spacing.three,paddingVertical:Spacing.two,fontSize:16}});
