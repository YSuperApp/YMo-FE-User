import {requireOptionalNativeModule} from 'expo';
import Constants from 'expo-constants';
import {Platform} from 'react-native';
import {pushConfig,savePushDevice,type NotificationRequest,type PushSetup} from './notification-model';

async function nativeNotifications() {
  if(!requireOptionalNativeModule('ExpoPushTokenManager'))return null;
  return import('expo-notifications');
}
export async function enableCustomerPush(request:NotificationRequest,prompt:boolean,signal:AbortSignal):Promise<PushSetup> {
  const Notifications=await nativeNotifications();
  if(!Notifications)return {status:'unsupported'};
  if(Platform.OS==='android')await Notifications.setNotificationChannelAsync('customer_bookings',{name:'Nhắc lịch đặt xe',importance:Notifications.AndroidImportance.HIGH,sound:'default'});
  let permission=await Notifications.getPermissionsAsync();
  if(prompt&&!permission.granted)permission=await Notifications.requestPermissionsAsync();
  if(!permission.granted)return {status:permission.canAskAgain?'default':'denied'};
  const projectId=Constants.expoConfig?.extra?.eas?.projectId??Constants.easConfig?.projectId??process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
  if(typeof projectId!=='string'||!projectId)return {status:'unconfigured'};
  const config=await pushConfig(request,signal);if(!config.expoEnabled)return {status:'unconfigured'};
  const token=await Notifications.getExpoPushTokenAsync({projectId});
  if(signal.aborted)return {status:'unavailable'};
  const revoke=await savePushDevice(request,{kind:'expo',endpoint:token.data},signal);
  if(signal.aborted){await revoke().catch(()=>{});return {status:'unavailable'};}
  return {status:'enabled',revoke:async()=>{await revoke();await Notifications.dismissAllNotificationsAsync();await Notifications.clearLastNotificationResponseAsync();}};
}
export async function listenCustomerPush(received:()=>void,tapped:()=>void,signal:AbortSignal):Promise<()=>void> {
  const Notifications=await nativeNotifications();if(!Notifications||signal.aborted)return ()=>{};
  Notifications.setNotificationHandler({handleNotification:async()=>({shouldPlaySound:true,shouldSetBadge:false,shouldShowBanner:true,shouldShowList:true})});
  const onReceived=Notifications.addNotificationReceivedListener(()=>{if(!signal.aborted)received();});
  const onTap=Notifications.addNotificationResponseReceivedListener(()=>{if(!signal.aborted)tapped();});
  const last=await Notifications.getLastNotificationResponseAsync();
  if(last&&!signal.aborted){await Notifications.clearLastNotificationResponseAsync();tapped();}
  return ()=>{onReceived.remove();onTap.remove();};
}
