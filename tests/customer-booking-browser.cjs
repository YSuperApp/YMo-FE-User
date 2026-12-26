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
 const page=await browser.newPage({viewport:{width:390,height:844}});page.setDefaultTimeout(15000);
 let active=null, creates=0,cancels=0,ownerQuotes=0;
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
   if(path.endsWith('/trips/active'))return respond(auth?200:401,{trip:active});
   if(path.endsWith('/trips')&&method==='POST'){
    assert(auth);creates++;const body=request.postDataJSON();
    assert.equal(body.paymentMethod,'cash');assert(!('amount' in body));assert(body.requestId&&body.quoteId);assert(ownerQuotes>0);
    active={id:'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',tripCode:'YMO-123',status:'pending-dispatch',version:1,serviceId:body.serviceId,pickupLabel:body.pickupLabel,destinationLabel:body.destinationLabel,distanceMeters:6000,durationSeconds:800,amount:35500,currency:'VND',paymentMethod:'cash',paymentStatus:'pending',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
    // Simulate a committed server write with a dropped HTTP response; FE must recover by GET active.
    return r.abort('failed');
   }
   if(path.endsWith('/cancel')){assert(auth);cancels++;const cancelled={...active,status:'cancelled',version:2,paymentStatus:'cancelled'};active=null;return respond(200,cancelled);}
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
  await page.getByText('Chờ ghép tài xế',{exact:true}).waitFor();
  assert.equal(creates,1);assert(ownerQuotes>=1);
  await page.getByRole('button',{name:'Hủy chuyến',exact:true}).click();
  await page.getByRole('button',{name:'Xác nhận hủy',exact:true}).click();
  await page.getByText('Đã hủy chuyến thành công.',{exact:true}).waitFor();
  assert.equal(cancels,1);assert.equal(active,null);
  console.log('Authenticated mobile UI PASS: owner quote, confirm, lost response recovery with single POST, pending, cancel.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
