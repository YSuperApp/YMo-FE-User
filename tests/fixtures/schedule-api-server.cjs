// Local-only synthetic API for browser verification. No external services or credentials.
const http=require('node:http');
const port=Number(process.env.YMO_SCHEDULE_FIXTURE_PORT||18089);
const identity={issuer:'schedule-ui-fixture',subject:'dev:schedule-fixture'};
const ids=['aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeee1','aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeee2','aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeee3'];
const make=(index,status,serviceId,pickupLabel,destinationLabel,amount,distanceMeters,scheduledPickupAt)=>({
 id:ids[index],tripCode:'YMO-FIXTURE-'+(index+1),status,serviceId,pickupLabel,destinationLabel,amount,currency:'VND',distanceMeters,scheduledPickupAt,
 createdAt:'2026-12-20T01:00:00Z',updatedAt:'2026-12-29T01:00:00Z',version:1,durationSeconds:3480,paymentMethod:'cash',paymentStatus:status==='cancelled'?'cancelled':'pending',
});
const trips=[
 make(0,'scheduled','motorbike','Vị trí hiện tại','FPT University HCMC, Đường D1, Tăng Nhơn Phú, TP.HCM',126915,23400,'2026-12-31T03:00:00Z'),
 make(1,'scheduled','car4','FPT University HCMC','Sân bay Tân Sơn Nhất, Tân Bình, TP.HCM',254430,21400,'2026-12-31T08:30:00Z'),
 make(2,'cancelled','car7','Vinhomes Grand Park','Ga Sài Gòn, Quận 3, TP.HCM',297316,24600,'2026-12-28T02:00:00Z'),
];
const notices=process.env.YMO_NOTIFICATION_FIXTURE==='true'?[
 {id:ids[0],tripId:ids[0],kind:'dispatched',title:'Đến giờ đặt xe',body:'YMo đang tự động tìm tài xế cho chuyến xe đã đặt lịch của bạn.',createdAt:new Date(Date.now()-3600000).toISOString(),readAt:new Date().toISOString()},
 {id:ids[1],tripId:ids[1],kind:'reminder-10',title:'Còn 10 phút đến giờ đặt xe',body:'Chuyến xe đã đặt lịch sẽ tự động được gửi tìm tài xế khi đến giờ đón.',createdAt:new Date(Date.now()-7200000).toISOString(),readAt:null},
 {id:ids[2],tripId:ids[2],kind:'reminder-30',title:'Còn 30 phút đến giờ đặt xe',body:'Bạn có thể xem hoặc hủy lịch trong YMo.',createdAt:new Date(Date.now()-86400000).toISOString(),readAt:null},
]:[];
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1:'+port);
 res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET,POST,PUT,DELETE,OPTIONS');
 res.setHeader('Access-Control-Allow-Headers','content-type,authorization');res.setHeader('Content-Type','application/json');
 const send=(code,data)=>{res.writeHead(code);res.end(data===undefined?'':JSON.stringify(data));};
 if(req.method==='OPTIONS')return send(204);
 if(url.pathname.endsWith('/dev-session')&&req.method==='POST')return send(200,{identity,accessToken:'fixture.header.signature',tokenType:'Bearer',expiresAt:new Date(Date.now()+600000).toISOString()});
 if(req.headers.authorization!=='Bearer fixture.header.signature')return send(401,{code:'FIXTURE_LOGIN_REQUIRED'});
 if(url.pathname.endsWith('/identity'))return send(200,identity);
 if(url.pathname==='/api/customer/notifications')return send(200,{items:notices,unreadCount:notices.filter(item=>!item.readAt).length});
 if(url.pathname==='/api/customer/notifications/read-all'&&req.method==='POST'){const now=new Date().toISOString();for(const item of notices)item.readAt??=now;return send(204);}
 const noticeRead=/^\/api\/customer\/notifications\/([^/]+)\/read$/.exec(url.pathname);
 if(noticeRead&&req.method==='POST'){const item=notices.find(n=>n.id===noticeRead[1]);if(!item)return send(404,{});item.readAt??=new Date().toISOString();return send(204);}
 if(url.pathname.endsWith('/push-config'))return send(200,{expoEnabled:false,webPublicKey:null});
 if(url.pathname.endsWith('/trips/active'))return send(200,{trip:trips.find(x=>x.status==='scheduled')??null});
 if(url.pathname.endsWith('/trips/latest-completed'))return send(200,{trip:null});
 if(url.pathname.endsWith('/trips/schedules')){
  const status=url.searchParams.get('status')||'upcoming';
  const upcoming=trips.filter(x=>x.status!=='cancelled'),cancelled=trips.filter(x=>x.status==='cancelled');
  return send(200,{items:status==='cancelled'?cancelled:upcoming,nextCursor:null,upcomingCount:upcoming.length,cancelledCount:cancelled.length});
 }
 const match=/\/trips\/([^/]+)(\/cancel)?$/.exec(url.pathname);
 if(match){const trip=trips.find(x=>x.id===match[1]);if(!trip)return send(404,{});
  if(match[2]&&req.method==='POST'){trip.status='cancelled';trip.paymentStatus='cancelled';trip.version++;trip.updatedAt=new Date().toISOString();}
  return send(200,trip);
 }
 return send(404,{code:'FIXTURE_NOT_FOUND'});
});
server.listen(port,'127.0.0.1',()=>process.stdout.write('Synthetic schedule API ready on '+port+'\n'));
process.on('SIGINT',()=>server.close());
