// Synthetic owner, history and quote fixtures only; intercept all provider traffic and never POST a trip.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
const {preview}=require('./fixtures/quotes.cjs');
const origin=process.env.YMO_BROWSER_ORIGIN||'http://127.0.0.1:8082';
const api='https://ymo-be-devt.onrender.com',bearer='fixture.header.signature',identity={issuer:'fixture',subject:'dev:history'};
const id='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',cursor='123:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const stops={pickup:{latitude:10.77,longitude:106.7},destination:{latitude:10.81,longitude:106.72}};
const item={id,tripCode:'YMO-HISTORY',status:'completed',serviceId:'car4',pickupLabel:'Fixture prior A',destinationLabel:'Fixture prior B',amount:84000,currency:'VND',paymentStatus:'paid',createdAt:'2026-12-26T01:00:00Z'};
const completedAt='2026-12-26T01:20:00Z';
const trip={...item,version:5,updatedAt:completedAt,distanceMeters:6000,durationSeconds:800,paymentMethod:'cash',driver:null,tracking:null,receipt:{completedAt,paidAt:completedAt,driver:null,canRate:false,rating:{stars:4,comment:'Fixture review',createdAt:'2026-12-26T01:21:00Z'}}};
const items=[item,...Array.from({length:19},(_,i)=>({...item,id:'bbbbbbbb-bbbb-cccc-dddd-'+String(i+1).padStart(12,'0'),tripCode:'YMO-'+(i+1),status:i%2?'unmatched':'cancelled',paymentStatus:'cancelled'}))];
const more={...items[1],id:'cccccccc-bbbb-cccc-dddd-eeeeeeeeeeee',tripCode:'YMO-LAST'};
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,authorization','content-type':'application/json'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.YMO_BROWSER_EXECUTABLE,headless:true,args:['--no-sandbox']});
 try{
 for(const scenario of ['mobile','desktop','empty','retry']){
  const page=await browser.newPage({viewport:scenario==='desktop'?{width:1440,height:900}:{width:390,height:844}});
  page.setDefaultTimeout(30000);let listCalls=0,moreCalls=0,detailCalls=0,quotes=0,posts=0;
  await page.route('https://maps.googleapis.com/**',r=>r.abort());
  await page.route('https://www.google.com/maps/embed**',r=>r.fulfill({contentType:'text/html',body:'<p>Fixture map</p>'}));
  await page.route(api+'/**',async r=>{
    const req=r.request(),method=req.method(),url=new URL(req.url()),path=url.pathname;
    const respond=(code,body)=>r.fulfill({status:code,headers,body:JSON.stringify(body)});
    if(method==='OPTIONS')return r.fulfill({status:204,headers});
    if(path.endsWith('/dev-session')&&method==='POST')return respond(200,{accessToken:bearer,tokenType:'Bearer',expiresAt:new Date(Date.now()+600000).toISOString(),identity});
    if(path.endsWith('/dev-session/logout'))return r.fulfill({status:204,headers});
    if(path.endsWith('/identity'))return respond(req.headers().authorization==='Bearer '+bearer?200:401,identity);
    if(path.includes('/trips')||path.endsWith('/quotes/preview'))assert.equal(req.headers().authorization,'Bearer '+bearer);
    if(path.endsWith('/trips/history')&&method==='GET'){
      listCalls++;
      if(scenario==='retry'&&listCalls===1)return respond(500,{});
      if(scenario==='empty')return respond(200,{items:[],nextCursor:null});
      if(url.searchParams.has('cursor')){assert.equal(url.searchParams.get('cursor'),cursor);moreCalls++;if(scenario==='retry'&&moreCalls===1)return respond(500,{});return respond(200,{items:[more],nextCursor:null});}
      return respond(200,{items,nextCursor:cursor});
    }
    if(path.endsWith('/trips/history/'+id)){detailCalls++;if(scenario==='retry'&&detailCalls===1)return respond(500,{});return respond(200,{trip,rebook:stops});}
    if(path.endsWith('/trips/active'))return respond(200,{trip:null});
    if(path.endsWith('/trips/latest-completed'))return respond(200,{trip});
    if(path.endsWith('/quotes/preview')){quotes++;const rbody=req.postDataJSON();assert.deepEqual(rbody.origin,stops.pickup);assert.deepEqual(rbody.destination,stops.destination);assert(!('amount' in rbody));return respond(200,preview(rbody.travelMode));}
    if(path.endsWith('/trips')&&method==='POST'){posts++;return respond(500,{});}
    return respond(404,{});
  });
  try{
    await page.goto(origin+'/history',{waitUntil:'networkidle'});
    await page.getByText('Đăng nhập để xem lịch sử',{exact:true}).waitFor();assert.equal(listCalls,0);
    await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
    await page.getByRole('button',{name:'Dùng tài khoản thử nghiệm'}).click();
    await page.getByLabel('Tài khoản thử nghiệm',{exact:true}).fill('fixture');await page.getByLabel('Mật khẩu thử nghiệm',{exact:true}).fill('synthetic-test');
    await page.getByRole('button',{name:'Kết nối phiên thử nghiệm',exact:true}).click();await page.getByText('Phiên thử nghiệm đang hoạt động',{exact:true}).waitFor();
    await page.locator('a[href="/history"]').first().click();
    if(scenario==='empty'){await page.getByText('Chưa có chuyến đi',{exact:true}).waitFor();assert.equal(posts,0);console.log('History fixture PASS: empty');continue;}
    if(scenario==='retry'){await page.getByText('Không tải được lịch sử',{exact:true}).waitFor();await page.getByRole('button',{name:'Thử lại',exact:true}).click();}
    await page.getByRole('button',{name:'Xem chi tiết chuyến YMO-HISTORY',exact:true}).waitFor();
    await page.getByRole('button',{name:'Tải thêm chuyến',exact:true}).click();
    if(scenario==='retry'){await page.getByRole('button',{name:'Thử tải thêm',exact:true}).click();}
    await page.getByRole('button',{name:'Xem chi tiết chuyến YMO-LAST',exact:true}).waitFor();
    assert.equal(await page.getByRole('button',{name:'Tải thêm chuyến',exact:true}).count(),0);
    await page.getByRole('button',{name:'Xem chi tiết chuyến YMO-HISTORY',exact:true}).click();
    if(scenario==='retry'){await page.getByText('Không tải được chi tiết',{exact:true}).waitFor();await page.getByRole('button',{name:'Thử lại',exact:true}).click();}
    await page.getByText('Biên nhận cước chuyến',{exact:true}).waitFor();
    await page.getByText('Đã ghi nhận đánh giá',{exact:true}).waitFor();
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.getByRole('button',{name:'Đặt lại chuyến',exact:true}).click();
    await page.locator('#ymo-booking-heading').waitFor();
    await page.getByText('82.000 đ',{exact:true}).first().waitFor();
    assert(quotes>0);assert.equal(posts,0);
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('ymo.booking-draft.v1')),null);
    if(scenario==='mobile'){
      await page.getByRole('button',{name:'Quay lại',exact:true}).click();
      await page.locator('a[href="/"]').first().click();
      assert.equal(await page.getByLabel('Điểm đón',{exact:true}).inputValue(),'');
      await page.locator('a[href="/account"]').first().click();
      await page.getByRole('button',{name:'Kết thúc phiên thử nghiệm'}).click();
      await page.getByText('Bạn đang ở chế độ khách',{exact:true}).waitFor();
      await page.locator('a[href="/history"]').first().click();
      await page.getByText('Đăng nhập để xem lịch sử',{exact:true}).waitFor();
      assert.equal(await page.getByText('Fixture prior A',{exact:true}).count(),0);
      await page.locator('a[href="/account"]').first().click();
      await page.getByRole('link',{name:'Kiểm tra chuyến đang chờ',exact:true}).click();
      await page.getByText('Chưa có hành trình',{exact:true}).waitFor();
    }
    console.log('History fixture PASS: '+scenario+' (fresh quote, no booking POST, private draft)');
  }catch(e){console.error('Fixture page:',(await page.locator('body').innerText().catch(()=>'' )).slice(0,2000));throw e;}finally{await page.close();}
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
