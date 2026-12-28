// Calendar behavior matches the driver trips page; all trip days use Vietnam time.
const pad=(value:number)=>String(value).padStart(2,'0');
export const historyDayKey=(iso:string)=>{
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(iso));
  const read=(type:string)=>parts.find(part=>part.type===type)!.value;
  return `${read('year')}-${read('month')}-${read('day')}`;
};
export function isHistoryDate(value:string){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<='0001-01-01'||value>='9999-12-31')return false;
  const date=new Date(value+'T00:00:00Z');
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
}
export function historyDayLabel(date:string,today:string){
  const daysAgo=(Date.parse(today+'T00:00:00Z')-Date.parse(date+'T00:00:00Z'))/86400000;
  const [year,month,day]=date.split('-');
  const short=`${day}/${month}`;
  return daysAgo===0?`Hôm nay, ${short}`:daysAgo===1?`Hôm qua, ${short}`:`${short}/${year}`;
}
export function buildCalendarDays(month:string):(string|null)[]{
  const start=new Date(month+'-01T00:00:00Z'),last=new Date(start);
  last.setUTCMonth(last.getUTCMonth()+1,0);
  const leading=(start.getUTCDay()+6)%7,count=last.getUTCDate();
  return Array.from({length:Math.ceil((leading+count)/7)*7},(_,index)=>{
    const day=index-leading+1;
    return day>=1&&day<=count?`${month}-${pad(day)}`:null;
  });
}
export function shiftCalendarMonth(month:string,delta:number){
  const date=new Date(month+'-01T00:00:00Z');date.setUTCMonth(date.getUTCMonth()+delta);
  if(date.getUTCFullYear()<1||date.getUTCFullYear()>9999)return month;
  const result=`${String(date.getUTCFullYear()).padStart(4,'0')}-${pad(date.getUTCMonth()+1)}`;
  return result;
}
