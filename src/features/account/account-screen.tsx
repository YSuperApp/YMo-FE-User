import { Link, useIsFocused } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AppIcon } from '@/components/brand/app-icon';
import { PageShell } from '@/components/brand/page-shell';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AppRoutes } from '@/navigation/routes';
import { SessionPanel } from '../session/session-panel';
import { useSession } from '../session/session-provider';
import { ProfilePanel } from './profile-panel';
import { SupportPanel } from '../support/support-panel';
import { PrivacyPanel } from './privacy-panel';

export function AccountScreen(){
  const theme=useTheme(),{state}=useSession(),focused=useIsFocused();
  const card=[styles.card,{backgroundColor:theme.surface,borderColor:theme.border}];
  return <PageShell>
    <ThemedText nativeID="ymo-page-heading" accessibilityRole="header" aria-level={1} style={styles.title}>Tài khoản</ThemedText>
    <View nativeID="ymo-account-content" style={styles.content}>
      <View style={card}>
        <View style={styles.header}><AppIcon name="person" size={42} color={theme.primary}/>
          <View style={styles.grow}><ThemedText testID="ymo-account-panel-title" type="subtitle">{state.status==='active'?'Tài khoản của bạn':'Chào mừng bạn đến với YMo'}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">{state.status==='active'?'Quản lý hồ sơ và phiên đăng nhập.':'Kết nối tài khoản để sử dụng dịch vụ.'}</ThemedText></View>
        </View>
        <SessionPanel/>
      </View>
      {state.status==='active'&&focused&&<View style={card}><ProfilePanel key={JSON.stringify([state.identity,state.expiresAt])}/></View>}
      <View style={card}><PrivacyPanel/></View>
      {focused&&<View style={card}><SupportPanel/></View>}
      <View style={card}>
        <ThemedText testID="ymo-account-panel-title" type="subtitle" accessibilityRole="header" aria-level={2}>Chuyến đi</ThemedText>
        <Link href={AppRoutes.history.href} style={[styles.link,{color:theme.primary}]}>Lịch sử chuyến đi</Link>
        <Link href={AppRoutes.booking.href} style={[styles.link,{color:theme.primary}]}>Kiểm tra chuyến đang chờ</Link>
        <Link href={AppRoutes.home.href} style={[styles.link,{color:theme.primary}]}>Về trang chủ</Link>
        <Link href={AppRoutes.services.href} style={[styles.link,{color:theme.primary}]}>Khám phá dịch vụ</Link>
      </View>
    </View>
  </PageShell>;
}
const styles=StyleSheet.create({title:{fontSize:32,lineHeight:42,fontWeight:'700'},content:{width:'100%',maxWidth:640,alignSelf:'center',gap:Spacing.four},
  card:{borderWidth:1,borderRadius:Radius.panel,padding:Spacing.four,gap:Spacing.four},header:{flexDirection:'row',alignItems:'center',gap:Spacing.three},grow:{flex:1},link:{fontSize:16,fontWeight:"600",paddingVertical:12}});
