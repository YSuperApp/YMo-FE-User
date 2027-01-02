// Uses synthetic trips and intercepts all APIs; never creates a real booking.
const {chromium}=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const origin=process.env.YMO_BROWSER_ORIGIN||'http://localhost:8090';
const id='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const identity={issuer:'fixture',subject:'dev:detail-ui'};
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,authorization','content-type':'application/json'};
const base={id,tripCode:'YMO-18',status:'completed',version:5,serviceId:'motorbike',pickupLabel:'Chợ Bến Thành, Quận 1, TP.HCM',destinationLabel:'Sân bay Tân Sơn Nhất, TP.HCM',amount:47639,currency:'VND',paymentStatus:'paid',paymentMethod:'cash',createdAt:'2026-12-27T01:42:00Z',updatedAt:'2026-12-27T02:02:00Z',distanceMeters:8200,durationSeconds:1200,driver:null,tracking:null};
const driver={name:'Nguyễn Văn Nam',rating:4.9,vehicleBrand:'YMo Bike',vehicleColor:'Xanh',licensePlate:'59D1-456.78',hasAvatar:true};
const avatar='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aG38AAAAASUVORK5CYII=';
const receipt={completedAt:base.updatedAt,paidAt:base.updatedAt,driver,canRate:false,rating:{stars:5,comment:'Chuyến đi tốt',createdAt:'2026-12-27T02:05:00Z'}};
async function login(page){
 await page.goto(origin+'/history',{waitUntil:'networkidle',timeout:60000});
 await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
 await page.getByRole('button',{name:'Dùng tài khoản thử nghiệm',exact:true}).click();
 await page.getByRole('textbox',{name:'Tài khoản thử nghiệm',exact:true}).fill('fixture-user');
 await page.getByLabel('Mật khẩu thử nghiệm',{exact:true}).fill('fixture-secret');
 await page.getByRole('button',{name:'Kết nối phiên thử nghiệm',exact:true}).click();
 await page.getByRole('button',{name:'Kết thúc phiên thử nghiệm',exact:true}).waitFor();
 await page.locator('a[href="/history"]').first().click();
 await page.getByTestId('history-trip-'+id).click();
 await page.getByRole('heading',{name:'Chi tiết chuyến đi',exact:true}).waitFor();
 await page.locator('#ymo-history-detail-identity').waitFor();
 await page.evaluate(()=>document.fonts.ready);
}
(async()=>{
 fs.mkdirSync('.expo/history-detail',{recursive:true});
 const browser=await chromium.launch({channel:'chrome',headless:true});let tripWrites=0;
 try{
  for(const [width,kind] of [[320,'completed'],[390,'completed'],[768,'completed'],[1024,'completed'],[1440,'completed'],[390,'cancelled'],[1440,'cancelled'],[320,'missing'],[390,'rate'],[390,'unmatched'],[390,'avatar-error']]){
   if(process.env.YMO_HISTORY_DETAIL_SCENARIO&&process.env.YMO_HISTORY_DETAIL_SCENARIO!==kind)continue;
   const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage();page.setDefaultTimeout(15000);
   await page.clock.setFixedTime(new Date('2026-12-28T03:00:00Z'));const errors=[];let ratingWrites=0,quoteRequests=0,avatarRequests=0;
   page.on('pageerror',e=>errors.push(e.name));
   const trip={...base,receipt:{...receipt}};
   if(kind==='cancelled'||kind==='unmatched'){trip.status=kind;trip.paymentStatus='cancelled';trip.receipt=null;trip.cancellation={actor:'customer',cancelledAt:'2026-12-27T01:44:00Z'};}
   if(kind==='missing'){trip.receipt=null;trip.paymentStatus='pending';}
   if(kind==='rate'){trip.receipt.rating=null;trip.receipt.canRate=true;}
   await context.route('https://maps.googleapis.com/**',r=>r.abort());
   await context.route('https://avatar.example.invalid/**',r=>{assert.equal(r.request().headers().authorization,undefined);return r.fulfill({status:404,body:''});});
   await context.route('**/api/**',async r=>{
    const req=r.request(),path=new URL(req.url()).pathname;
    const reply=(status,data)=>r.fulfill({status,headers,body:JSON.stringify(data)});
    if(req.method()==='OPTIONS')return r.fulfill({status:204,headers});
    if(path.endsWith('/dev-session'))return reply(200,{accessToken:'fixture.header.signature',tokenType:'Bearer',expiresAt:'2026-12-28T03:10:00Z',identity});
    if(path.endsWith('/identity'))return reply(200,identity);
    if(path.endsWith('/trips/history'))return reply(200,{items:[trip],nextCursor:null});
    if(path.endsWith('/trips/history/'+id))return reply(200,{trip,rebook:kind==='missing'?null:{pickup:{latitude:10.77,longitude:106.7},destination:{latitude:10.81,longitude:106.72}}});
    if(path.endsWith('/trips/'+id+'/driver-avatar')){avatarRequests++;assert.equal(req.headers().authorization,'Bearer fixture.header.signature');return reply(200,{uri:kind==='avatar-error'?'https://avatar.example.invalid/broken.png':avatar});}
    if(path.endsWith('/trips/'+id+'/rating')){ratingWrites++;trip.receipt.rating={...req.postDataJSON(),createdAt:'2026-12-28T02:00:00Z'};trip.receipt.canRate=false;return reply(200,trip.receipt.rating);}
    if(path.endsWith('/trips/active'))return reply(200,{trip:null});
    if(path.endsWith('/support'))return reply(200,[]);
    if(path.endsWith('/quotes/preview')){quoteRequests++;const data=require('./fixtures/quotes.cjs').preview(req.postDataJSON().travelMode);for(const quote of data.quotes)quote.expiresAt='2026-12-28T03:30:00Z';return reply(200,data);}
    if(path.endsWith('/trips')&&req.method()==='POST'){tripWrites++;return reply(500,{});}
    return reply(404,{});
   });
   const failedImage=kind==='avatar-error'?page.waitForResponse(r=>r.url()==='https://avatar.example.invalid/broken.png'):null;
   await login(page);
   if(trip.receipt?.driver?.hasAvatar){
    if(kind==='avatar-error'){
     await failedImage;
     await page.getByTestId('history-driver-avatar').locator('img').waitFor({state:'hidden'});
     await page.getByTestId('history-driver-avatar').getByText('VN',{exact:true}).waitFor();
     assert.equal(await page.getByTestId('history-driver-avatar').locator('img').count(),0);
    }else await page.getByTestId('history-driver-avatar').locator('img').evaluate(e=>new Promise((resolve,reject)=>{if(e.complete)return e.naturalWidth>0?resolve():reject(Error('Avatar decode failed'));e.onload=()=>resolve();e.onerror=()=>reject(Error('Avatar decode failed'));}));
    assert(avatarRequests>0);
   }else assert.equal(avatarRequests,0);
   const body=await page.locator('#ymo-history-detail-screen').innerText();
   assert(body.includes(base.pickupLabel)&&body.includes(base.destinationLabel));
   assert(!body.includes('Giảm giá'));assert(!body.includes('Đã hoàn tiền'));
   assert.equal(await page.getByRole('button',{name:'Xem biên nhận',exact:true}).count(),0);
   const workspace=await page.locator('#ymo-history-detail-workspace').boundingBox();
   assert(workspace.x>=0&&workspace.x+workspace.width<=width+1);
   if(width>=1024){
    const a=await page.locator('#ymo-history-detail-primary').boundingBox(),b=await page.locator('#ymo-history-detail-secondary').boundingBox();
    assert(Math.abs(a.y-b.y)<2&&a.x+a.width<b.x);assert(await page.locator('#ymo-navigation').isVisible());
   }else{
    assert(!(await page.locator('#ymo-navigation').isVisible()));assert(!(await page.locator('#ymo-mobile-header').isVisible()));
   }
   assert(!(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)));
   if(kind==='cancelled'){
    assert(body.includes('Thông tin hủy chuyến')&&body.includes('Khách hàng')&&body.includes('08:44'));
    assert(!body.includes('Thông tin tài xế')&&!body.includes('Thời gian hoàn thành'));
   }else if(kind==='completed'||kind==='avatar-error'){
    assert(body.includes('Nguyễn Văn Nam')&&body.includes('Rất hài lòng')&&body.includes('Chuyến đi tốt'));
    assert.equal(await page.getByRole('button',{name:'Đánh giá chuyến đi',exact:true}).count(),0);
   }else if(kind==='missing'){
    assert(body.includes('Chưa có thông tin tài xế')&&body.includes('Chưa xác nhận thu tiền'));
    assert(await page.getByRole('button',{name:'Đặt lại chuyến',exact:true}).isDisabled());
    await page.getByRole('button',{name:'Đánh giá chuyến đi',exact:true}).click();
    await page.getByRole('radio',{name:'4 sao',exact:true}).click();
    assert(await page.getByRole('button',{name:'Gửi đánh giá',exact:true}).isDisabled());
    await page.getByText('Bạn có thể gửi đánh giá sau khi thanh toán chuyến đi được xác nhận.',{exact:true}).waitFor();
    await page.getByRole('button',{name:width<768?'Quay lại chuyến đi':'Đóng',exact:true}).click();
   }else if(kind==='rate'){
    await page.getByRole('button',{name:'Đánh giá chuyến đi',exact:true}).click();
    const closeRating=page.getByRole('button',{name:width<768?'Quay lại chuyến đi':'Đóng',exact:true});
    if(width<768){await page.locator('#ymo-trip-rating-page').waitFor();assert.equal(await page.getByRole('dialog',{name:'Đánh giá chuyến đi',exact:true}).count(),0);}
    else await page.getByRole('dialog',{name:'Đánh giá chuyến đi',exact:true}).waitFor();
    await page.getByRole('radio',{name:'4 sao',exact:true}).click();
    await page.getByLabel('Nhận xét tài xế',{exact:true}).fill('Tài xế thân thiện');
    await page.getByRole('button',{name:'Gửi đánh giá',exact:true}).click();
    await page.getByText('Đã ghi nhận đánh giá',{exact:true}).waitFor();
    await closeRating.click();
    await page.locator('#ymo-history-detail-rating').getByText('Hài lòng',{exact:true}).waitFor();
    await page.locator('#ymo-history-detail-rating').getByText('Tài xế thân thiện',{exact:true}).waitFor();
    assert.equal(await page.getByRole('button',{name:'Đánh giá chuyến đi',exact:true}).count(),0);
    assert.equal(ratingWrites,1);
   }
   await page.locator('#ymo-history-detail-page').evaluate(e=>e.scrollTop=0);
   await page.screenshot({path:'.expo/history-detail/'+width+'-'+kind+'.png',fullPage:true});
   await page.getByRole('button',{name:'Hỗ trợ chuyến đi',exact:true}).click();
   await page.getByText('Chuyến liên quan: YMO-18',{exact:true}).waitFor();
   await page.getByRole('button',{name:'Đóng',exact:true}).click();
   await page.getByRole('button',{name:'Quay lại lịch sử',exact:true}).click();
   await page.getByTestId('history-trip-'+id).waitFor();assert(await page.locator('#ymo-navigation').isVisible());
   if(kind==='rate'){
    await page.getByTestId('history-trip-'+id).click();await page.locator('#ymo-history-detail-identity').waitFor();
    await page.getByRole('button',{name:'Đặt lại chuyến',exact:true}).click();
    await page.locator('#ymo-booking-heading').waitFor();
    await page.waitForFunction(()=>document.getElementById('ymo-booking-workspace')?.textContent.includes('35.500'));
    assert(quoteRequests>0);assert(!(await page.locator('#ymo-booking-workspace').innerText()).includes('47.639'));
    assert(!(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)));
   }
   assert.deepEqual(errors,[]);console.log(width+' '+kind+': passed');await context.close();
  }
  assert.equal(tripWrites,0);console.log('No real trip writes.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
