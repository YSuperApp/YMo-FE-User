import type {CustomerNotice} from './notification-model.ts';

// Vietnam has a fixed UTC+7 offset; group by the user's service timezone.
export const notificationDate=(iso:string)=>new Date(Date.parse(iso)+7*3600000).toISOString().slice(0,10);
export const notificationTime=(iso:string)=>new Date(Date.parse(iso)+7*3600000).toISOString().slice(11,16);
export function notificationDayTitle(date:string,now=new Date()){
 if(date===notificationDate(now.toISOString()))return 'Hôm nay';
 if(date===notificationDate(new Date(now.getTime()-86400000).toISOString()))return 'Hôm qua';
 return date.split('-').reverse().join('/');
}
export function customerNoticeSections(items:readonly CustomerNotice[],unreadOnly:boolean,now=new Date()){
 const groups=new Map<string,CustomerNotice[]>();
 const sorted=items.filter(item=>!unreadOnly||!item.readAt).sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)||b.id.localeCompare(a.id));
 for(const item of sorted){const date=notificationDate(item.createdAt),group=groups.get(date)??[];group.push(item);groups.set(date,group);}
 return [...groups].map(([date,data])=>({date,title:notificationDayTitle(date,now),data}));
}
