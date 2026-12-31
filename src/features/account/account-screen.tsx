import { Link, useIsFocused } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import { ActionButton } from '@/components/brand/action-button';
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
import { profileOwnership } from './profile-ownership';

export function AccountScreen(){
  const theme=useTheme(),{state}=useSession(),focused=useIsFocused();
  const webOrigin=Platform.OS==='web'&&typeof window!=='undefined'?window.location.origin:null;
  const ownership=profileOwnership(state,webOrigin);
  const card=[styles.card,{backgroundColor:theme.surface,borderColor:theme.border}];
  return <PageShell>
    <ThemedText nativeID="ymo-page-heading" accessibilityRole="header" aria-level={1} style={styles.title}>Tài khoản</ThemedText>
    <View style={styles.content}>
      <View style={card}>
        <View style={styles.header}><AppIcon name="person" size={42} color={theme.primary}/>
          <View style={styles.grow}><ThemedText type="subtitle">{state.status==='active'?'Tài khoản của bạn':'Chào mừng bạn đến với YMo'}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">{state.status==='active'?(ownership.kind==='host'?'Hồ sơ được quản lý tại YSuperApp.':'Quản lý hồ sơ và phiên đăng nhập.'):'Kết nối tài khoản để sử dụng dịch vụ.'}</ThemedText></View>
        </View>
        <SessionPanel/>
      </View>
      {ownership.kind==='local-dev'&&focused&&<View style={card}><ProfilePanel key={JSON.stringify([state.identity,state.expiresAt])}/></View>}
      {ownership.kind==='host'&&focused&&<View style={card}>
        <ThemedText type="subtitle" accessibilityRole="header" aria-level={2}>Hồ sơ YSuperApp</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">Cập nhật thông tin tài khoản tại YSuperApp. YMo sử dụng phiên liên kết và lịch sử chuyến đi của bạn.</ThemedText>
        {ownership.href?<ActionButton label="Quản lý hồ sơ tại YSuperApp" onPress={()=>{
          // Fixed, allowlisted destination. Never forward a bearer, subject, return URL or query.
          if(typeof window!=='undefined'){
            const current=profileOwnership(state,window.location.origin);
            if(current.kind==='host'&&current.href)window.location.assign(current.href);
          }
        }}/>:<ThemedText type="small">Mở YSuperApp để quản lý hồ sơ.</ThemedText>}
      </View>}
      <View style={card}><PrivacyPanel hostManaged={ownership.kind==='host'}/></View>
      {focused&&<View style={card}><SupportPanel/></View>}
      <View style={card}>
        <ThemedText type="subtitle" accessibilityRole="header" aria-level={2}>Chuyến đi</ThemedText>
        <Link href={AppRoutes.history.href} style={[styles.link,{color:theme.primary}]}>Lịch sử chuyến đi</Link>
        <Link href={AppRoutes.booking.href} style={[styles.link,{color:theme.primary}]}>Kiểm tra chuyến đang chờ</Link>
        <Link href={AppRoutes.home.href} style={[styles.link,{color:theme.primary}]}>Về trang chủ</Link>
      </View>
    </View>
  </PageShell>;
}
const styles=StyleSheet.create({title:{fontSize:32,lineHeight:42,fontWeight:'700'},content:{width:'100%',maxWidth:640,alignSelf:'center',gap:Spacing.four},
  card:{borderWidth:1,borderRadius:Radius.panel,padding:Spacing.four,gap:Spacing.four},header:{flexDirection:'row',alignItems:'center',gap:Spacing.three},grow:{flex:1},link:{fontSize:16,fontWeight:"600",paddingVertical:12}});
