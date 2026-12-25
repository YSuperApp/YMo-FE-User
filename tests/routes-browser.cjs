// Synthetic route and map fixtures, no real API usage or trip mutations.
const {chromium}=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const sdk=require('./fixtures/google-maps.cjs');
const origin=process.env.YMO_BROWSER_ORIGIN||'http://localhost:8082';
const sdkMode=process.env.YMO_BROWSER_MAP_MODE==='sdk';
const mode=sdkMode?'server-sdk':'embed-temporary';
const fareFixture=require('./fixtures/quotes.cjs');
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type','Content-Type':'application/json'};
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.YMO_BROWSER_EXECUTABLE?{executablePath:process.env.YMO_BROWSER_EXECUTABLE}:{channel:'chrome'})});
 const results=[];
 try{
  for(const width of [320,390,768,1024,1440]){
   const context=await browser.newContext({viewport:{width,height:950}}),page=await context.newPage();
   page.setDefaultTimeout(15000);
   const requests=[], errors=[], mutations=[];
   let outcome='success';
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(r.method()==='POST'&&!['/api/customer/quotes/preview','/api/customer/places/autocomplete','/api/customer/places/details'].includes(new URL(r.url()).pathname))mutations.push(new URL(r.url()).pathname);});
   await context.route('https://www.google.com/maps/embed**',r=>r.fulfill({contentType:'text/html',body:'<p>Embed fixture</p>'}));
   await context.route('https://maps.googleapis.com/**',r=>r.fulfill({contentType:'application/javascript',body:sdk}));
   await context.route('**/api/customer/places/**',r=>r.fulfill({status:r.request().method()==='OPTIONS'?204:200,headers,body:r.request().method()==='OPTIONS'?'':'{"suggestions":[]}'}));
   await context.route('**/api/customer/quotes/preview',async r=>{
    if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
    const input=r.request().postDataJSON();requests.push(input);const requestedOutcome=outcome;
    const distance=input.travelMode==='DRIVE'?4200:12345;
    const response=fareFixture.preview(input.travelMode,distance,input.travelMode==='DRIVE'?600:1560,requestedOutcome,requestedOutcome==='near-expiry'?1400:300000);
    if(response.route && input.travelMode==='DRIVE')response.route.encodedPolyline='_p~iF~ps|U_ulLnnqC';
    await r.fulfill({status:requestedOutcome==='limited'?429:requestedOutcome==='unavailable'?503:200,headers,body:JSON.stringify(response)}).catch(()=>{});
   });
   await page.goto(origin,{waitUntil:'networkidle'});
   await page.getByRole('combobox',{name:'Điểm đón',exact:true}).fill('Điểm đón A');
   await page.getByRole('combobox',{name:'Điểm đến',exact:true}).fill('Điểm đến B');
   await page.getByRole('button',{name:'Đặt xe ngay',exact:true}).click();
   await page.getByText('12,3 km',{exact:true}).waitFor();
   assert.equal(await page.getByTestId('route-duration').innerText(),'26 phút');
   assert.equal(await page.getByTestId('booking-total').innerText(),'70.398 đ');
   await page.getByRole('radio',{name:/^Ô tô 4 chỗ,.*58\.800 đ/}).waitFor();
   await page.getByRole('radio',{name:/^Ô tô 7 chỗ,.*67\.200 đ/}).waitFor();
   assert.deepEqual(requests.map(r=>r.travelMode).sort(),['DRIVE','TWO_WHEELER']);
   for(const request of requests){assert.deepEqual(request.origin,{address:'Điểm đón A'});assert.deepEqual(request.destination,{address:'Điểm đến B'});}
   if(sdkMode){
    await page.waitForFunction(()=>window.__routePath?.length===3);
    assert.equal(await page.locator('iframe[data-ymo-map-mode="embed"]').count(),0);
   }else{
    const frame=page.locator('iframe[data-ymo-map-mode="embed"]');
    await frame.waitFor();
    const params=new URL(await frame.getAttribute('src')).searchParams;
    assert.equal(params.get('origin'),'Điểm đón A');
    assert.equal(params.get('destination'),'Điểm đến B');
    assert.equal(params.get('mode'),'driving');
    await page.getByText('Bản đồ nhúng chỉ xem trước đường ô tô; tuyến đường và báo giá xe máy được tính riêng.',{exact:true}).waitFor();
   }
   assert.equal(await page.locator('#ymo-selected-stops').count(),0);
   assert.equal(await page.getByRole('radio',{name:/^Xe máy,/}).getAttribute('aria-checked'),'true');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await page.getByRole('radio',{name:/^Ô tô 4 chỗ,/}).click();
   await page.getByText('4,2 km',{exact:true}).waitFor();
   assert.equal(await page.getByTestId('booking-total').innerText(),'58.800 đ');
   if(sdkMode)await page.waitForFunction(()=>window.__routePath?.length===2);
   const carCalls=requests.length;assert.equal(carCalls,2,'No extra request on switching to car');
   await page.getByRole('radio',{name:/^Ô tô 7 chỗ,/}).click();
   await page.waitForTimeout(450);
   assert.equal(requests.length,carCalls,'Car4 and Car7 share one route and quote response');
   assert.equal(await page.getByTestId('booking-total').innerText(),'67.200 đ');
   assert.equal(await page.getByTestId('route-distance').innerText(),'4,2 km');
   // A cached, still-valid motorcycle quote and path return immediately.
   await page.getByRole('radio',{name:/^Xe máy,/}).click();
   await page.getByText('12,3 km',{exact:true}).waitFor();
   assert.equal(await page.getByTestId('booking-total').innerText(),'70.398 đ');
   if(sdkMode)await page.waitForFunction(()=>window.__routePath?.length===3);
   await page.getByRole('radio',{name:/^Ô tô 4 chỗ,/}).click();
   await page.getByText('4,2 km',{exact:true}).waitFor();
   assert.equal(requests.length,2,'Switching vehicle retains both mode responses');
   outcome='limited';
   await page.getByRole('button',{name:'Chỉnh sửa điểm đón và điểm đến',exact:true}).click();
   await page.getByRole('combobox',{name:'Điểm đến mới',exact:true}).fill('Điểm đến C');
   await page.getByRole('button',{name:'Lưu hành trình',exact:true}).click();
   await page.locator('#ymo-route-preview').getByText('Dịch vụ tuyến đường đang tạm giới hạn.',{exact:true}).waitFor();
   assert.equal(await page.getByTestId('route-distance').count(),0);
   outcome='no-route'; await page.getByRole('button',{name:'Thử lại tuyến đường',exact:true}).click();
   await page.locator('#ymo-route-preview').getByText(/Chưa tìm thấy tuyến đường phù hợp/).waitFor();
   outcome='unavailable'; await page.getByRole('button',{name:'Thử lại tuyến đường',exact:true}).click();
   await page.locator('#ymo-route-preview').getByText('Dịch vụ báo giá đang tạm thời gián đoạn. Vui lòng thử lại.',{exact:true}).waitFor();
   outcome='fare-unavailable'; await page.getByRole('button',{name:'Thử lại tuyến đường',exact:true}).click();
   await page.getByText('4,2 km',{exact:true}).waitFor();
   assert.equal(await page.getByTestId('booking-total').innerText(),'—');
   assert.equal(await page.getByRole('button',{name:'Đặt xe',exact:true}).isDisabled(),true);
   outcome='success'; await page.getByRole('button',{name:'Tính lại giá',exact:true}).click();
   await page.getByText('4,2 km',{exact:true}).waitFor();
   assert.equal(await page.getByTestId('booking-total').innerText(),'58.800 đ');
   assert.ok(requests.some(r=>r.travelMode==='DRIVE'&&r.destination.address==='Điểm đến C'));
   assert.equal(await page.getByText('Chọn để tính',{exact:true}).count(),0);
   if(width===390){
    outcome='near-expiry';
    await page.getByRole('button',{name:'Chỉnh sửa điểm đón và điểm đến',exact:true}).click();
    await page.getByRole('combobox',{name:'Điểm đến mới',exact:true}).fill('Điểm đến D');
    await page.getByRole('button',{name:'Lưu hành trình',exact:true}).click();
    await page.getByRole('radio',{name:/^Xe máy,/}).click();
    await page.getByText('12,3 km',{exact:true}).waitFor();
    assert.equal(await page.getByTestId('booking-total').innerText(),'70.398 đ');
    await page.getByText('Báo giá đã hết hạn. Vui lòng tính lại.',{exact:true}).waitFor();
    assert.equal(await page.getByTestId('booking-total').innerText(),'—');
    assert.equal(await page.getByRole('button',{name:'Đặt xe',exact:true}).isDisabled(),true);
    const expiredCalls=requests.length;await page.waitForTimeout(400);
    assert.equal(requests.length,expiredCalls,'Expired quote must not auto retry');
    outcome='success';await page.getByRole('button',{name:'Tính lại giá',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('[data-testid="booking-total"]')?.textContent==='70.398 đ');
    await page.getByRole('radio',{name:/^Ô tô 4 chỗ,/}).click();
    await page.getByText('4,2 km',{exact:true}).waitFor();
   }
   await page.reload({waitUntil:'networkidle'});await page.getByText('4,2 km',{exact:true}).waitFor();
   await page.getByRole('button',{name:'Quay lại',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('input[aria-label="Điểm đón"]')?.value==='Điểm đón A');
   assert.equal(await page.getByRole('combobox',{name:'Điểm đón',exact:true}).inputValue(),'Điểm đón A');
   assert.equal(await page.getByRole('combobox',{name:'Điểm đến',exact:true}).inputValue(),width===390?'Điểm đến D':'Điểm đến C');
   assert.deepEqual(mutations,[]);assert.deepEqual(errors,[]);
   results.push({width,requests:requests.length,mode,status:'PASS'});await context.close();
  }
  fs.mkdirSync('.expo/route-evidence',{recursive:true});
  fs.writeFileSync('.expo/route-evidence/routes-'+mode+'.json',JSON.stringify({fixture:true,results},null,2));
  console.log(JSON.stringify({fixture:true,results}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
