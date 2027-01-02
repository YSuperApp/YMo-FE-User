// Synthetic customer session/history only. Intercepts every API request; never writes a real trip.
const {chromium}=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const origin=process.env.YMO_BROWSER_ORIGIN||'http://localhost:8090';
const identity={issuer:'fixture',subject:'dev:history-ui'},bearer='fixture.header.signature';
const id='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',cursor='123:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const item={id,tripCode:'YMO-101',status:'completed',serviceId:'car4',pickupLabel:'Chợ Bến Thành, Quận 1, TP.HCM',destinationLabel:'Sân bay Tân Sơn Nhất, TP.HCM',amount:84000,currency:'VND',paymentStatus:'paid',createdAt:'2026-12-27T01:00:00Z',distanceMeters:6000,paymentMethod:'cash'};
const cancelled={...item,id:'bbbbbbbb-bbbb-cccc-dddd-eeeeeeeeeeee',tripCode:'YMO-102',status:'cancelled',paymentStatus:'cancelled',createdAt:'2026-12-26T17:30:00Z'};
const unmatched={...item,id:'cccccccc-bbbb-cccc-dddd-eeeeeeeeeeee',tripCode:'YMO-103',status:'unmatched',paymentStatus:'cancelled',createdAt:'2026-12-26T16:59:00Z'};
const trip={...item,version:5,updatedAt:'2026-12-27T01:20:00Z',durationSeconds:800,driver:null,tracking:null,receipt:{completedAt:'2026-12-27T01:20:00Z',paidAt:'2026-12-27T01:20:00Z',driver:null,canRate:false,rating:null}};
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,authorization','content-type':'application/json'};
const day=iso=>new Date(Date.parse(iso)+7*3600000).toISOString().slice(0,10);
async function chooseStatus(page,current,value){await page.getByRole('button',{name:'Lọc chuyến đi: '+current,exact:true}).click();await page.getByRole('radio',{name:value,exact:true}).click();}
async function chooseDate(page,date){await page.getByRole('button',{name:'Chọn ngày xem chuyến đi',exact:true}).click();await page.getByRole('button',{name:'Ngày '+date,exact:true}).click();}
async function cardCount(page,count){await page.waitForFunction(n=>document.querySelectorAll('[data-testid^="history-trip-"]').length===n,count);}
(async()=>{fs.mkdirSync('.expo/history-ui',{recursive:true});const browser=await chromium.launch({channel:'chrome',headless:true});let writes=0;
 try{
  for(const [width,scenario] of [[320,'cards'],[390,'cards'],[1024,'cards'],[1440,'cards'],[390,'empty'],[390,'retry'],[390,'stale'],[390,'pagination']]){
   if(process.env.YMO_HISTORY_SCENARIO&&scenario!==process.env.YMO_HISTORY_SCENARIO)continue;
   const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage();page.setDefaultTimeout(15000);await page.clock.setFixedTime(new Date('2026-12-28T03:00:00Z'));
   const errors=[],queries=[];let failed=false;page.on('pageerror',error=>errors.push(error.name));
   await context.route('https://maps.googleapis.com/**',r=>r.abort());
   await context.route('**/api/**',async r=>{
    const request=r.request(),url=new URL(request.url()),path=url.pathname;
    const respond=(status,data)=>r.fulfill({status,headers,body:JSON.stringify(data)});
    if(request.method()==='OPTIONS')return r.fulfill({status:204,headers});
    if(path.endsWith('/dev-session'))return respond(200,{accessToken:bearer,tokenType:'Bearer',expiresAt:'2026-12-28T03:10:00Z',identity});
    if(path.endsWith('/identity'))return respond(200,identity);
    if(path.includes('/trips/history'))assert.equal(request.headers().authorization,'Bearer '+bearer);
    if(path.endsWith('/trips/history')){
     queries.push(Object.fromEntries(url.searchParams));
     if(scenario==='retry'&&!failed){failed=true;return respond(500,{});}
     if(scenario==='empty')return respond(200,{items:[],nextCursor:null});
     if(scenario==='pagination'&&url.searchParams.get('status')==='cancelled'){
      if(url.searchParams.has('cursor'))return respond(200,{items:[{...cancelled,id:'eeeeeeee-bbbb-cccc-dddd-eeeeeeeeeeee',tripCode:'YMO-LAST'}],nextCursor:null});
      return respond(200,{items:Array.from({length:20},(_,i)=>({...cancelled,id:'dddddddd-bbbb-cccc-dddd-'+String(i).padStart(12,'0'),tripCode:'YMO-PAGE-'+i})),nextCursor:cursor});
     }
     const status=url.searchParams.get('status')??'all',date=url.searchParams.get('date');
     const items=[item,cancelled,unmatched].filter(row=>(status==='all'||status===row.status)&&(!date||day(row.createdAt)===date));
     if(scenario==='stale'&&status==='completed'){await new Promise(resolve=>setTimeout(resolve,800));try{return await respond(200,{items,nextCursor:null});}catch{return;}}
     return respond(200,{items,nextCursor:null});
    }
    if(path.endsWith('/trips/history/'+id))return respond(200,{trip,rebook:null});
    if(path.endsWith('/trips')&&request.method()==='POST'){writes++;return respond(500,{});}
    if(path.endsWith('/trips/active'))return respond(200,{trip:null});
    return respond(404,{});
   });
   await page.goto(origin+'/history',{waitUntil:'networkidle',timeout:60000});
   await page.getByText('Đăng nhập để xem lịch sử',{exact:true}).waitFor();assert.equal(queries.length,0);
   await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();await page.getByRole('button',{name:'Dùng tài khoản thử nghiệm',exact:true}).click();
   await page.getByRole('textbox',{name:'Tài khoản thử nghiệm',exact:true}).fill('fixture-user');await page.getByLabel('Mật khẩu thử nghiệm',{exact:true}).fill('fixture-secret');
   await page.getByRole('button',{name:'Kết nối phiên thử nghiệm',exact:true}).click();await page.getByRole('button',{name:'Kết thúc phiên thử nghiệm',exact:true}).waitFor();
   await page.locator('a[href="/history"]').first().click();await page.locator('#ymo-history-heading').waitFor();
   if(scenario==='empty'){await page.getByText('Chưa có chuyến đi',{exact:true}).waitFor();await page.getByRole('button',{name:'Xem tất cả chuyến đi',exact:true}).waitFor();}
   else{
    if(scenario==='retry'){await page.getByText('Không tải được lịch sử',{exact:true}).waitFor();await page.getByRole('button',{name:'Thử lại',exact:true}).click();}
    const complete=page.getByTestId('history-trip-'+id),cancel=page.getByTestId('history-trip-'+cancelled.id);
    await complete.waitFor();await page.evaluate(()=>document.fonts.ready);await cardCount(page,3);
    await complete.getByText('Hoàn thành',{exact:true}).waitFor();await cancel.getByText('Đã hủy',{exact:true}).waitFor();await complete.getByText('Giá chuyến',{exact:true}).waitFor();await cancel.getByText('Giá dự kiến',{exact:true}).waitFor();
    assert((await complete.boundingBox()).height<130);assert(!(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)));
    await page.screenshot({path:'.expo/history-ui/'+width+'-'+scenario+'.png',fullPage:true});
    if(scenario==='cards'){
     assert.equal(await cancel.getByRole('button',{name:/Đánh giá chuyến/}).count(),0);
     await complete.getByRole('button',{name:'Đánh giá chuyến '+item.tripCode,exact:true}).click();
     if(width<768){await page.locator('#ymo-trip-rating-page').waitFor();assert.equal(await page.getByRole('dialog',{name:'Đánh giá chuyến đi',exact:true}).count(),0);}
     else await page.getByRole('dialog',{name:'Đánh giá chuyến đi',exact:true}).waitFor();
     await page.getByRole('radio',{name:'4 sao',exact:true}).click();
     await page.getByLabel('Nhận xét tài xế',{exact:true}).fill('Chuyến đi tốt');
     assert(await page.getByRole('button',{name:'Gửi đánh giá',exact:true}).isDisabled());
     await page.getByText('Tính năng gửi đánh giá hiện chưa khả dụng. Vui lòng thử lại sau.',{exact:true}).waitFor();
     await page.getByRole('button',{name:width<768?'Quay lại chuyến đi':'Đóng',exact:true}).click();
     await complete.waitFor();
    }
    if(width>=1024){const nav=await page.locator('#ymo-navigation-inner').evaluate(e=>[...e.querySelectorAll(':scope > a')].filter(a=>getComputedStyle(a).display!=='none').map(a=>({font:getComputedStyle(a.querySelector('[data-testid="desktop-label"]')).fontSize,icon:getComputedStyle(a.querySelector('[data-testid="desktop-nav-icon"]')).display})));assert.equal(nav.length,4);for(const link of nav){assert.equal(link.font,'14px');assert.notEqual(link.icon,'none');}}
    if(scenario==='pagination'){
     await chooseStatus(page,'Tất cả','Đã hủy');await chooseDate(page,'27/12/2026');await page.getByRole('button',{name:'Xem chi tiết chuyến YMO-PAGE-0',exact:true}).waitFor();
     await page.waitForFunction(()=>{const e=document.getElementById('ymo-history-list');return e.scrollHeight>e.clientHeight+100;});
     // Virtualized rows increase the measured scroll height as they enter view.
     for(let attempt=0;attempt<6&&!queries.some(query=>query.cursor);attempt++){await page.locator('#ymo-history-list').hover();await page.mouse.wheel(0,1400);await page.waitForTimeout(200);}
     try{await page.getByRole('button',{name:'Xem chi tiết chuyến YMO-LAST',exact:true}).waitFor();}catch(error){console.log(JSON.stringify({queries,scroll:await page.locator('#ymo-history-list').evaluate(e=>({height:e.clientHeight,total:e.scrollHeight,top:e.scrollTop})),cards:await page.locator('[data-testid^="history-trip-"]').count()}));throw error;}
     assert(queries.some(query=>query.cursor===cursor&&query.status==='cancelled'&&query.date==='2026-12-27'));
    }else if(scenario==='stale'){
     await chooseStatus(page,'Tất cả','Hoàn thành');await page.waitForTimeout(50);await chooseStatus(page,'Hoàn thành','Đã hủy');await cancel.waitFor();await page.waitForTimeout(900);await cardCount(page,1);assert.equal(await complete.count(),0);
    }else{
     await page.getByRole('button',{name:'Hôm qua, 27/12, 2 chuyến',exact:true}).click();await cardCount(page,1);await page.getByRole('button',{name:'Hôm qua, 27/12, 2 chuyến',exact:true}).click();await cardCount(page,3);
     await chooseStatus(page,'Tất cả','Hoàn thành');await complete.waitFor();await cardCount(page,1);assert.equal(await cancel.count(),0);
     await chooseStatus(page,'Hoàn thành','Tất cả');await cardCount(page,3);
     await page.getByRole('button',{name:'Chọn ngày xem chuyến đi',exact:true}).click();await page.getByRole('dialog',{name:'Chọn ngày chuyến đi',exact:true}).waitFor();
     await page.getByRole('button',{name:'Tháng trước',exact:true}).click();await page.getByText('Tháng 11, 2026',{exact:true}).waitFor();await page.getByRole('button',{name:'Tháng sau',exact:true}).click();
     if(width===390)await page.screenshot({path:'.expo/history-ui/calendar.png'});
     await page.getByRole('button',{name:'Ngày 27/12/2026',exact:true}).click();await cardCount(page,2);
     await chooseStatus(page,'Tất cả','Đã hủy');await cancel.waitFor();await cardCount(page,1);assert(queries.some(query=>query.date==='2026-12-27'&&query.status==='cancelled'));
     await chooseStatus(page,'Đã hủy','Hoàn thành');await chooseDate(page,'26/12/2026');await page.getByText('Chưa có chuyến đi',{exact:true}).waitFor();
     await page.getByRole('button',{name:'Xem tất cả chuyến đi',exact:true}).click();await complete.waitFor();await cardCount(page,3);
     await page.getByRole('button',{name:'Lọc chuyến đi: Tất cả',exact:true}).click();await page.getByRole('dialog',{name:'Lọc chuyến đi',exact:true}).waitFor();await page.keyboard.press('Escape');await page.getByRole('dialog',{name:'Lọc chuyến đi',exact:true}).waitFor({state:'hidden'});
     await complete.click();await page.getByRole('heading',{name:'Chi tiết chuyến đi',exact:true}).waitFor();await page.getByRole('button',{name:'Quay lại lịch sử',exact:true}).click();await complete.waitFor();
    }
   }
   assert.deepEqual(errors,[]);assert(!(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)));console.log(width+' '+scenario+': passed');await context.close();
  }
  assert.equal(writes,0);console.log('No trip writes.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
