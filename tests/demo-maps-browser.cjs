// Run against an auto-mode exported Web build with synthetic SDK/Embed keys and
// EXPO_PUBLIC_GOOGLE_GEOCODING_PROVIDER=demo-v4. Intercept every map/lookup/quote.
const { chromium }=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const { choose,fulfillPlace,pointFor,reset,attachRoute }=require('./fixtures/confirmed-places.cjs');
const { preview,headers }=require('./fixtures/quotes.cjs');
const sdk=require('./fixtures/google-maps.cjs');
const origin=process.env.YMO_BROWSER_ORIGIN||'http://localhost:8082';
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.YMO_BROWSER_EXECUTABLE?{executablePath:process.env.YMO_BROWSER_EXECUTABLE}:{channel:'chrome'})});
 try {
  for(const scenario of ['sdk','denied']){
   reset();
   const context=await browser.newContext({viewport:{width:scenario==='sdk'?390:1440,height:950}});
   const page=await context.newPage();page.setDefaultTimeout(20000);
   const sdkKeys=[],embedKeys=[],quotes=[],v4=[],beReverse=[];const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await context.route('https://maps.googleapis.com/**',r=>{
    sdkKeys.push(new URL(r.request().url()).searchParams.get('key'));
    return r.fulfill({contentType:'application/javascript',body:scenario==='sdk'?sdk:'window.gm_authFailure();'});
   });
   await context.route('https://www.google.com/maps/embed**',r=>{
    embedKeys.push(new URL(r.request().url()).searchParams.get('key'));return r.fulfill({contentType:'text/html',body:'<p>Embed fixture</p>'});
   });
   await context.route('**/api/customer/places/**',r=>{
    if(r.request().url().endsWith('/reverse')){beReverse.push(r.request().url());return r.fulfill({status:503,headers,body:'{}'});}
    return fulfillPlace(r);
   });
   await context.route('**/api/ymo/reverse-geocode',r=>{
    const point=r.request().postDataJSON();v4.push(point);
    return r.fulfill({contentType:'application/json',body:JSON.stringify({location:{...point,placeId:'v4-fixture',address:'Địa chỉ đã chọn thử nghiệm'}})});
   });
   await context.route('**/api/customer/quotes/preview',r=>{
    if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
    const input=r.request().postDataJSON();quotes.push(input);
    return r.fulfill({headers,body:JSON.stringify(attachRoute(preview(input.travelMode),input,input.travelMode))});
   });
   await page.goto(origin,{waitUntil:'networkidle'});
   await choose(page,'Điểm đón','Điểm đón Demo');
   await choose(page,'Điểm đến','Điểm đến Demo');
   await page.getByRole('button',{name:'Đặt xe ngay',exact:true}).click();
   await page.waitForURL('**/booking');await page.getByTestId('route-distance').waitFor();
   const expected=pointFor('Điểm đón Demo');
   assert.equal(quotes.length,2);
   for(const q of quotes){assert.deepEqual(q.origin,expected);assert.deepEqual(q.destination,pointFor('Điểm đến Demo'));}
   if(scenario==='sdk'){
    await page.locator('#ymo-booking-map [data-ymo-map-mode="sdk"]').waitFor();
    await page.waitForFunction(()=>window.__routePath?.length>=2);
    assert.equal(embedKeys.length,0);
   }else{
    await page.locator('#ymo-booking-map iframe[data-ymo-map-mode="embed"]').waitFor();
    await page.getByText(/Bản đồ nhúng chỉ xem trước đường ô tô/).waitFor();
    assert.equal(await page.getByRole('button',{name:'Hiển thị vị trí của tôi',exact:true}).count(),0);
    assert.equal(embedKeys[0],'fixture-embed-key');
   }
   assert.deepEqual(sdkKeys,['fixture-sdk-key']);
   await page.getByRole('button',{name:'Chỉnh sửa điểm đón và điểm đến',exact:true}).click();
   await page.getByRole('button',{name:'Chọn điểm đón trên bản đồ',exact:true}).click();
   if(scenario==='sdk'){
    await page.locator('[data-map-fixture="true"]').last().click();
    await page.getByRole('button',{name:'Xác nhận vị trí trên bản đồ',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('input[aria-label="Điểm đón mới"]')?.value==='Địa chỉ đã chọn thử nghiệm');
    assert.equal(v4.length,1);
   }else{
    await page.getByText('Chưa tải được bản đồ. Bạn có thể quay lại nhập địa chỉ.',{exact:true}).waitFor();
    assert.equal(await page.getByRole('button',{name:'Xác nhận vị trí trên bản đồ',exact:true}).isDisabled(),true);
    assert.equal(v4.length,0);
   }
   assert.equal(beReverse.length,0);assert.deepEqual(errors,[]);
   console.log(JSON.stringify({scenario,status:'PASS',sdkRequests:sdkKeys.length,embedRequests:embedKeys.length,reverseV4:v4.length,noRealTrip:true}));
   await context.close();
  }
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
