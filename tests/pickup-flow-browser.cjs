// SDK-only pickup flow. All provider responses/GPS are synthetic; never submit a trip.
const {chromium}=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const sdk=require('./fixtures/google-maps.cjs'),{preview}=require('./fixtures/quotes.cjs');
const origin=process.env.YMO_BROWSER_ORIGIN||'http://localhost:8081';
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,authorization','content-type':'application/json'};
const output=path.resolve('.expo/pickup-sdk-browser');
(async()=>{
 fs.mkdirSync(output,{recursive:true});const browser=await chromium.launch({channel:'chrome',headless:true});let writes=0;
 try{
  for(const [scenario,width,height] of [['precise',1440,900],['denied',390,844],['coarse',320,600],['sdk-denied',390,844],['reverse-retry',1024,600]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:width<768,...(scenario!=='denied'?{permissions:['geolocation'],geolocation:{latitude:10.772,longitude:106.698,accuracy:scenario==='coarse'?1800:8}}:{})});
   const page=await context.newPage();page.setDefaultTimeout(30000);const errors=[],points=[],origins=[];let sdkRequests=0,embedRequests=0,reverseRequests=0,failReverse=false;
   page.on('pageerror',e=>errors.push(e.message));
   await context.route('https://maps.googleapis.com/**',r=>{sdkRequests++;return r.fulfill({contentType:'application/javascript',body:scenario==='sdk-denied'?'window.gm_authFailure();':sdk});});
   await context.route('https://www.google.com/maps/embed**',r=>{embedRequests++;return r.fulfill({contentType:'text/html',body:'Unexpected embed'});});
   await context.route('**/api/customer/**',async r=>{
    if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
    const url=new URL(r.request().url()),body=r.request().postDataJSON();let data;
    if(url.pathname.endsWith('/autocomplete'))data={suggestions:[{placeId:'market',label:'Chợ Bến Thành, TP.HCM'}]};
    else if(url.pathname.endsWith('/details'))data={placeId:'market',address:'Chợ Bến Thành, TP.HCM',latitude:10.772,longitude:106.698};
    else if(url.pathname.endsWith('/reverse')){
     reverseRequests++;points.push({latitude:body.latitude,longitude:body.longitude});
     if(failReverse||scenario==='reverse-retry'&&reverseRequests===1)return r.fulfill({status:503,headers,body:'{"code":"PLACES_UNAVAILABLE"}'});
     data={location:{placeId:'reverse',address:'123 Đường Lê Lợi, Bến Thành, TP.HCM',latitude:body.latitude,longitude:body.longitude}};
    }else if(url.pathname.endsWith('/preview')){origins.push(body.origin);data=preview(body.travelMode);}
    else if(url.pathname.endsWith('/trips')&&r.request().method()==='POST'){writes++;return r.fulfill({status:500,headers,body:'{}'});}
    else data={trip:null};
    return r.fulfill({status:200,headers,body:JSON.stringify(data)});
   });
   await page.goto(origin,{waitUntil:'networkidle',timeout:60000});
   await page.getByRole('button',{name:'Đặt xe ngay',exact:true}).click();await page.getByText('Vui lòng nhập điểm đến của bạn.',{exact:true}).waitFor();
   await page.getByRole('combobox',{name:'Bạn muốn đi đâu?',exact:true}).fill('Nhà thờ Đức Bà, TP.HCM');await page.keyboard.press('Tab');
   await page.getByRole('button',{name:'Đặt xe ngay',exact:true}).click();await page.getByRole('heading',{name:'Xác nhận điểm đón',exact:true}).waitFor();
   const input=page.getByRole('textbox',{name:'Địa chỉ điểm đón',exact:true}),confirm=page.getByRole('button',{name:'Xác nhận điểm đón',exact:true});
   if(scenario==='denied'){await page.getByText(/Chưa có quyền vị trí/).waitFor();assert(await confirm.isDisabled());}
   else if(scenario==='reverse-retry'){
    await page.getByText(/Chưa tra được địa chỉ điểm đón/).waitFor();assert.equal(await input.inputValue(),'');await page.getByRole('button',{name:'Thử lấy địa chỉ lại',exact:true}).click();
   }
   if(scenario!=='denied')await page.waitForFunction(()=>document.querySelector('input[aria-label="Địa chỉ điểm đón"]')?.value==='123 Đường Lê Lợi, Bến Thành, TP.HCM');
   if(scenario==='sdk-denied'){
    await page.getByRole('alert').waitFor();await page.getByRole('button',{name:'Tải lại trang',exact:true}).waitFor();assert.equal(await page.locator('iframe').count(),0);
   }else await page.waitForFunction(()=>window.__mapFixture&&document.querySelector('[data-map-fixture=true]'));
   await input.fill('Chợ Bến Thành');assert(await confirm.isDisabled());await page.getByRole('button',{name:'Tìm kiếm',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('input[aria-label="Địa chỉ điểm đón"]')?.value==='Chợ Bến Thành, TP.HCM');
   if(scenario!=='sdk-denied'){
    await page.waitForFunction(()=>window.__lastMapPoint?.lat===10.772);
    const map=page.locator('[data-map-fixture=true]'),bounds=await map.boundingBox();
    const before=await page.locator('#ymo-pickup-map').evaluate(e=>{const p=[...e.querySelectorAll('div')].find(d=>d.style.left==='50%'&&d.style.top==='50%');if(!p)return null;const a=p.getBoundingClientRect(),b=e.getBoundingClientRect();return {x:a.x-b.x,y:a.y-b.y};});
    const count=points.length;await map.click({position:{x:30,y:100}});assert.equal(points.length,count,'background click must not jump the fixed pin');failReverse=true;
    if(width<768){
     const session=await context.newCDPSession(page),x=bounds.x+50,y=bounds.y+100;
     await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+40,y:y+20}]});
     await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();
    }else{await page.mouse.move(bounds.x+50,bounds.y+100);await page.mouse.down();await page.mouse.move(bounds.x+90,bounds.y+120,{steps:4});await page.mouse.up();}
    await page.waitForFunction(()=>window.__lastMapPoint?.lat===10.83);await page.getByText(/Chưa tra được địa chỉ điểm đón/).waitFor();
    const after=await page.locator('#ymo-pickup-map').evaluate(e=>{const p=[...e.querySelectorAll('div')].find(d=>d.style.left==='50%'&&d.style.top==='50%');if(!p)return null;const a=p.getBoundingClientRect(),b=e.getBoundingClientRect();return {x:a.x-b.x,y:a.y-b.y};});
    assert(before&&after);assert.equal(after.x,before.x);assert.equal(after.y,before.y);
   }
   assert.equal(await page.locator('iframe').count(),0);assert.equal(embedRequests,0);assert(sdkRequests>0);
   for(const name of ['Lấy vị trí hiện tại làm điểm đón','Phóng to bản đồ điểm đón','Thu nhỏ bản đồ điểm đón'])assert.equal(await page.getByRole('button',{name,exact:true}).count(),0);
   assert.equal(await page.getByText('Điểm đón đã chọn',{exact:true}).count(),0);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await page.screenshot({path:path.join(output,scenario+'.png')});
   await confirm.click();await page.getByRole('heading',{name:'Xác nhận đặt xe',level:1,exact:true}).waitFor();await page.getByText('Nhà thờ Đức Bà, TP.HCM',{exact:true}).waitFor();
   await page.waitForFunction(()=>document.querySelector('[data-testid=booking-total]')?.textContent?.includes('35.500'));
   if(scenario!=='sdk-denied')assert.deepEqual(origins.at(-1),points.at(-1),'quote receives the adjusted center after address lookup failure');
   await page.goBack();await page.getByRole('heading',{name:'Xác nhận điểm đón',exact:true}).waitFor();await page.reload({waitUntil:'networkidle'});
   await page.waitForFunction(()=>document.getElementById('ymo-pickup-confirm')?.getAttribute('aria-disabled')!=='true');assert(!(await confirm.isDisabled()));
   assert.deepEqual(errors,[]);console.log(scenario+': passed');await context.close();
  }
  assert.equal(writes,0);console.log('No trip writes.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
