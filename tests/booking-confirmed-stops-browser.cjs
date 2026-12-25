// Incident regression: ambiguous names, stale coordinates, coarse GPS, mismatched quote.
const { chromium }=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const {headers,preview}=require('./fixtures/quotes.cjs');
const {encodePath,attachRoute}=require('./fixtures/confirmed-places.cjs');
const origin=process.env.YMO_BROWSER_ORIGIN||'http://localhost:8082';
const fpt={latitude:10.84077,longitude:106.81004},tdt={latitude:10.72942,longitude:106.69931};
const a='Đại học FPT, TP.HCM',b='Đại học Tôn Đức Thắng, TP.HCM';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.YMO_BROWSER_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  for(const width of [390,1440]){
   const context=await browser.newContext({viewport:{width,height:950}});
   const page=await context.newPage();page.setDefaultTimeout(20000);
   let quoteCalls=[],gpsReads=0,scenario='valid'; const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await context.addInitScript(point=>{
    let reads=0;
    navigator.permissions.query=async()=>({state:'granted',addEventListener(){},removeEventListener(){}});
    navigator.geolocation.getCurrentPosition=success=>setTimeout(()=>{reads++;window.__gpsReads=reads;success({coords:{...point,accuracy:reads===3?8:1800,altitude:null,altitudeAccuracy:null,heading:null,speed:null},timestamp:Date.now()});},0);
   },fpt);
   await context.route('https://www.google.com/maps/embed**',r=>r.fulfill({contentType:'text/html',body:'<p>Embed fixture</p>'}));
   await context.route('https://maps.googleapis.com/**',r=>r.abort());
   await context.route('**/api/customer/places/**',r=>{
    const req=r.request();if(req.method()==='OPTIONS')return r.fulfill({status:204,headers});
    const value=req.postDataJSON();const path=new URL(req.url()).pathname;
    const body=path.endsWith('/autocomplete')?{suggestions:[{placeId:value.query.includes('FPT')?'fpt-hcm':'tdt-hcm',label:value.query.includes('FPT')?a:b}]}:
     path.endsWith('/details')?{placeId:value.placeId,address:value.placeId==='fpt-hcm'?a:b,...(value.placeId==='fpt-hcm'?fpt:tdt)}:{location:null};
    return r.fulfill({headers,body:JSON.stringify(body)});
   });
   await context.route('**/api/customer/quotes/preview',r=>{
    if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
    const req=r.request().postDataJSON();quoteCalls.push(req);
    const reply=attachRoute(preview(req.travelMode,scenario==='mismatch'?1635400:23000,3124),req,req.travelMode);
    if(scenario==='mismatch')reply.route.encodedPolyline=encodePath([{latitude:21.03,longitude:105.8},tdt]);
    return r.fulfill({headers,body:JSON.stringify(reply)});
   });
   await page.goto(origin,{waitUntil:'networkidle'});
   const pick=page.getByRole('combobox',{name:'Điểm đón',exact:true}),dest=page.getByRole('combobox',{name:'Điểm đến',exact:true});
   await page.getByRole('button',{name:'Dùng vị trí hiện tại cho điểm đón',exact:true}).click();
   await page.getByText(/Vị trí GPS chưa đủ chính xác.*1800 m/).waitFor();
   gpsReads=await page.evaluate(()=>window.__gpsReads);assert.equal(gpsReads,2);
   assert.equal(await pick.inputValue(),'');
   await pick.fill('Đại học FPT');await dest.fill('Đại học Tôn Đức Thắng');
   await page.getByRole('button',{name:'Đặt xe ngay',exact:true}).click();
   await page.getByText(/Vui lòng chọn điểm đón chính xác/).waitFor();
   assert.equal(quoteCalls.length,0);assert.ok(!page.url().endsWith('/booking'));
   assert.equal(await page.getByText(/Vị trí GPS chưa đủ chính xác/).count(),0);
   await pick.fill('Đại học FPT');await page.getByRole('option',{name:a,exact:true}).click();await page.waitForFunction(a=>document.querySelector('input[aria-label="Điểm đón"]')?.value===a,a);
   await dest.fill('Đại học Tôn Đức Thắng');await page.getByRole('option',{name:b,exact:true}).click();await page.waitForFunction(b=>document.querySelector('input[aria-label="Điểm đến"]')?.value===b,b);
   await page.getByRole('button',{name:'Đặt xe ngay',exact:true}).click();
   await page.waitForURL('**/booking');await page.getByTestId('route-distance').waitFor();
   assert.equal(await page.getByTestId('route-distance').innerText(),'23 km');
   assert.equal(quoteCalls.length,2);for(const q of quoteCalls){assert.deepEqual(q.origin,fpt);assert.deepEqual(q.destination,tdt);}
   const map=new URL(await page.locator('#ymo-booking-map iframe').getAttribute('src')).searchParams;
   assert.equal(map.get('origin'),fpt.latitude+','+fpt.longitude);assert.equal(map.get('destination'),tdt.latitude+','+tdt.longitude);
   await page.getByRole('button',{name:'Chỉnh sửa điểm đón và điểm đến',exact:true}).click();
   await page.getByRole('combobox',{name:'Điểm đón mới'}).fill('Đại học FPT');
   await page.getByRole('button',{name:'Lưu hành trình',exact:true}).click();
   await page.getByText(/Vui lòng chọn điểm đón chính xác/).waitFor();
   assert.equal(quoteCalls.length,2);
   await page.getByRole('button',{name:'Dùng vị trí hiện tại cho điểm đón',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('input[aria-label="Điểm đón mới"]')?.value==='Vị trí hiện tại');
   scenario='mismatch';
   await page.getByRole('button',{name:'Lưu hành trình',exact:true}).click();
   // Force new previews using the persisted confirmed coordinates.
   await page.reload({waitUntil:'networkidle'});
   await page.getByText(/Tuyến đường trả về không khớp điểm đã chọn/).first().waitFor();
   assert.equal(await page.getByTestId('route-distance').count(),0);
   assert.equal(await page.getByTestId('booking-total').innerText(),'—');
   assert.equal(await page.getByRole('button',{name:'Đặt xe',exact:true}).isDisabled(),true);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({width,status:'PASS',gpsReads,quoteCalls:quoteCalls.length}));
   await context.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
