import {createContext,useContext} from 'react';
import type {NoticePage,PushStatus} from './notification-model';

type NoticeContext={page:NoticePage;error:string;pushStatus:PushStatus;enabling:boolean;enable:()=>Promise<void>;refresh:()=>Promise<void>;read:(id:string)=>Promise<void>;markingAll:boolean;readAll:()=>Promise<void>};

// Keep context identity separate from component modules re-evaluated by Fast Refresh.
export const CustomerNotificationsContext=createContext<NoticeContext|null>(null);

export function useCustomerNotifications(){
  const value=useContext(CustomerNotificationsContext);
  if(!value)throw Error('CustomerNotificationsProvider required');
  return value;
}
