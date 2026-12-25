const {choose,fulfillPlace,pointFor,reset,attachRoute}=require('./fixtures/confirmed-places.cjs');
// Synthetic API only; run against local exported DEV-session-enabled web build.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.YMO_BROWSER_ORIGIN||'http://127.0.0.1:8082';
const {preview}=require('./fixtures/quotes.cjs');
const sdk=require('./fixtures/google-maps.cjs');
const api='https://ymo-be-devt.onrender.com';
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,authorization','content-type':'application/json'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.YMO_BROWSER_EXECUTABLE,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844}});page.setDefaultTimeout(30000);
 let active=null, creates=0,cancels=0,ownerQuotes=0,details=0;
 const requestIds=new Set(),quoteIds=new Set();
 const bearer='fixture.header.signature',identity={issuer:'fixture',subject:'dev:fixture'};
 try{
  await page.route('https://maps.googleapis.com/**',r=>r.fulfill({contentType:'application/javascript',body:sdk}));
  await page.route('https://www.google.com/maps/embed**',r=>r.fulfill({contentType:'text/html',body:'<p>Map fixture</p>'}));
  await page.route(api+'/**',async r=>{
   const request=r.request(),method=request.method(),path=new URL(request.url()).pathname;
   if(method==='OPTIONS')return r.fulfill({status:204,headers});
   const auth=request.headers().authorization==='Bearer '+bearer;
   const respond=(status,body)=>r.fulfill({status,headers,body:body===undefined?'':JSON.stringify(body)});
   if(path.endsWith('/dev-session')&&method==='POST')return respond(200,{accessToken:bearer,tokenType:'Bearer',expiresAt:new Date(Date.now()+600000).toISOString(),identity});
   if(path.endsWith('/identity'))return respond(auth?200:401,identity);
   if(path.endsWith('/quotes/preview')){if(auth)ownerQuotes++;const input=request.postDataJSON();return respond(200,attachRoute(preview(input.travelMode),input,input.travelMode));}
   if(path.includes('/places/'))return fulfillPlace(r);
   if(path.endsWith('/trips/active'))return respond(auth?200:401,{trip:active&&['searching','assigned','arrived','in-progress'].includes(active.status)?active:null});
   if(path.endsWith('/trips')&&method==='POST'){
    assert(auth);creates++;const body=request.postDataJSON();
    assert.equal(body.paymentMethod,'cash');assert(!('amount' in body));assert(body.requestId&&body.quoteId);assert(ownerQuotes>0);
    assert(!requestIds.has(body.requestId)&&!quoteIds.has(body.quoteId));requestIds.add(body.requestId);quoteIds.add(body.quoteId);
    active={id:'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeee'+creates,tripCode:'YMO-12'+creates,status:'searching',version:1,serviceId:body.serviceId,pickupLabel:body.pickupLabel,destinationLabel:body.destinationLabel,distanceMeters:6000,durationSeconds:800,amount:35500,currency:'VND',paymentMethod:'cash',paymentStatus:'pending',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),searchUntil:new Date(Date.now()+180000).toISOString(),driver:null};
    return respond(201,active);
   }
   if(path.endsWith('/cancel')){assert(auth);cancels++;const cancelled={...active,status:'cancelled',version:active.version+1,paymentStatus:'cancelled',searchUntil:null,driver:null};active=null;return respond(200,cancelled);}
   if(active&&path.endsWith('/trips/'+active.id)){assert(auth);details++;return respond(200,active);}
   return respond(404,{});
  });
  await page.goto(origin+'/account');await page.getByRole('button',{name:'Dùng tài khoản thử nghiệm'}).click();
  await page.getByLabel('Tài khoản thử nghiệm',{exact:true}).fill('fixture');await page.getByLabel('Mật khẩu thử nghiệm',{exact:true}).fill('synthetic-test');
  await page.getByRole('button',{name:'Kết nối phiên thử nghiệm',exact:true}).click();await page.getByText('Phiên thử nghiệm đang hoạt động',{exact:true}).waitFor();
  await page.getByRole('link',{name:'Về trang chủ',exact:true}).click();
  await choose(page,'Điểm đón','Public fixture pickup');
  await choose(page,'Điểm đến','Public fixture destination');
  await page.getByRole('button',{name:'Đặt xe ngay',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('[data-testid=booking-total]')?.textContent==='35.500 đ');
  await page.getByRole('button',{name:'Đặt xe',exact:true}).click();
  await page.getByRole('button',{name:'Xác nhận đặt xe',exact:true}).click();
  await page.getByText('Đang tìm tài xế',{exact:true}).waitFor();
  assert.equal(creates,1);
  active={...active,status:'unmatched',version:2,searchUntil:null};
  // No manual refresh: detail polling must retain the terminal result, not discard it.
  await page.getByText('Chưa tìm được tài xế',{exact:true}).waitFor({timeout:20000});
  assert(details>0);assert.equal(await page.getByRole('button',{name:'Hủy chuyến',exact:true}).count(),0);
  const oldQuotes=ownerQuotes;
  await page.getByRole('button',{name:'Thử lại hoặc đổi loại xe',exact:true}).click();
  active=null;
  await page.waitForFunction(()=>document.querySelector('[data-testid=booking-total]')?.textContent==='35.500 đ');
  assert(ownerQuotes>oldQuotes);
  await page.getByRole('button',{name:'Đặt xe',exact:true}).click();
  await page.getByRole('button',{name:'Xác nhận đặt xe',exact:true}).click();
  await page.getByText('Đang tìm tài xế',{exact:true}).waitFor();
  assert.equal(creates,2);
  active={...active,status:'assigned',version:2,searchUntil:null,driver:{name:'Tài xế kiểm thử',rating:4.8,vehicleBrand:'Xe kiểm thử',vehicleColor:'Xanh',licensePlate:'FIXTURE'}};
  await page.getByText('Đã tìm thấy tài xế',{exact:true}).waitFor({timeout:20000});
  await page.getByText('FIXTURE',{exact:true}).waitFor();
  active={...active,status:'arrived',version:3};
  await page.getByText('Tài xế đã đến',{exact:true}).waitFor({timeout:20000});
  // Stale response must not roll back arrived status.
  active={...active,status:'assigned',version:2};
  const oldDetails=details;
  await Promise.all([page.waitForResponse(r=>r.url().endsWith('/trips/'+active.id)),page.getByRole('button',{name:'Kiểm tra trạng thái',exact:true}).click()]);
  assert(details>oldDetails);
  await page.getByText('Tài xế đã đến',{exact:true}).waitFor();
  active={...active,status:'arrived',version:3};
  await page.getByRole('button',{name:'Hủy chuyến',exact:true}).click();
  await page.getByRole('button',{name:'Xác nhận hủy',exact:true}).click();
  await page.getByText('Đã hủy chuyến thành công.',{exact:true}).waitFor();
  assert.equal(cancels,1);assert.equal(active,null);
  console.log('Phase07 browser fixture PASS: polling, unmatched, fresh quote retry, assigned driver summary, arrived, stale snapshot, cancel.');
 }catch(error){console.error('Fixture page:',await page.locator('body').innerText().catch(()=>''));throw error;}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
