// Browser fixtures: test local Web behavior without a real user location or provider charges.
const { chromium } = require(process.env.YMO_PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const origin = process.env.YMO_BROWSER_ORIGIN || 'http://localhost:8082';
const sdk = require('./fixtures/google-maps.cjs');
const sizes = [320,360,375,390,412,430,480,600,768,820,1024,1280,1366,1440,1600,1920,2560];
(async () => {
  const browser = await chromium.launch({headless:true,...(process.env.YMO_BROWSER_EXECUTABLE ? {executablePath:process.env.YMO_BROWSER_EXECUTABLE} : {channel:'chrome'})});
  const results = [];
  try {
    for (const scenario of ['denied','unavailable','timeout','coarse','sdk-denied']) {
      const context = await browser.newContext({viewport:{width:390,height:844}});
      const page = await context.newPage(); page.setDefaultTimeout(15000);
      let sdkRequests=0,lookupRequests=0; const errors=[];
      page.on('pageerror', e=>errors.push(e.message));
      await context.addInitScript(scenario => {
        navigator.permissions.query = async()=>({state:scenario==='denied'?'denied':'granted',addEventListener(){},removeEventListener(){}});
        navigator.geolocation.getCurrentPosition = (success,error)=>{
          if(scenario==='timeout') return;
          if(scenario==='denied'||scenario==='unavailable') setTimeout(()=>error({code:scenario==='denied'?1:2,message:'fixture'}),0);
          else setTimeout(()=>success({coords:{latitude:10.8,longitude:106.7,accuracy:scenario==='coarse'?1800:8,altitude:null,altitudeAccuracy:null,heading:null,speed:null},timestamp:Date.now()}),0);
        };
        if(scenario==='timeout'){const timer=window.setTimeout;window.setTimeout=(fn,ms,...args)=>timer(fn,ms===15000?120:ms,...args);}
      },scenario);
      await context.route('https://maps.googleapis.com/**',route=>{sdkRequests++;return route.fulfill({contentType:'application/javascript',body:scenario==='sdk-denied'?'window.gm_authFailure();':sdk});});
      await context.route('https://www.google.com/maps/embed**',route=>route.fulfill({contentType:'text/html',body:'<p>Embed fixture</p>'}));
      await context.route('**/api/customer/quotes/preview',route=>route.fulfill({status:route.request().method()==='OPTIONS'?204:200,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type','Content-Type':'application/json'},body:route.request().method()==='OPTIONS'?'':'{"route":null,"quotes":[],"fareStatus":"no-route"}'}));
await context.route('**/api/customer/places/**',route=>{lookupRequests++;return route.fulfill({status:503,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type'},body:'{}'});});
      await page.goto(origin,{waitUntil:'networkidle'});
      const pickup=page.getByRole('combobox',{name:'Điểm đón',exact:true});
      if(scenario==='sdk-denied') {
        await page.getByRole('button',{name:'Chọn điểm đón trên bản đồ',exact:true}).click();
        await page.getByText('Chưa tải được bản đồ. Bạn có thể quay lại nhập địa chỉ.',{exact:true}).waitFor();
        assert.equal(await page.getByRole('button',{name:'Xác nhận vị trí trên bản đồ',exact:true}).isDisabled(),true);
        await page.getByRole('button',{name:'Đóng',exact:true}).click();
        await page.getByRole('button',{name:'Chọn điểm đón trên bản đồ',exact:true}).click();
        await page.getByText('Chưa tải được bản đồ. Bạn có thể quay lại nhập địa chỉ.',{exact:true}).waitFor();
        await page.getByRole('button',{name:'Đóng',exact:true}).click();
        assert.equal(sdkRequests,1,'Denied SDK is not automatically retried');
      } else {
        const gps=page.getByRole('button',{name:'Dùng vị trí hiện tại cho điểm đón',exact:true});
        await gps.click();
        if(scenario==='coarse') {
          await page.getByRole('heading',{name:'Xác nhận vị trí hiện tại',exact:true}).waitFor();
          assert.equal(await page.getByText(/Vị trí GPS chưa đủ chính xác/).count(),0);
          assert.equal(await pickup.inputValue(),'');
          await page.getByRole('button',{name:'Đóng',exact:true}).click();
        } else await page.getByText(scenario==='denied' ? /Chưa có quyền vị trí/ : /Chưa lấy được vị trí/).waitFor();
        assert.equal(await pickup.inputValue(),''); assert.equal(await gps.isDisabled(),false);
        assert.equal(lookupRequests,0,'GPS failure must not call place APIs');
      }
      await pickup.fill('Điểm đón nhập tay');
      await page.getByRole('combobox',{name:'Điểm đến',exact:true}).fill('Điểm đến nhập tay');
      await page.getByRole('button',{name:'Đặt xe ngay',exact:true}).click();
      await page.waitForURL('**/booking');
      await page.getByText('Điểm đón nhập tay',{exact:true}).waitFor();
      await page.getByText('Điểm đến nhập tay',{exact:true}).waitFor();
      if(process.env.YMO_BROWSER_MAP_MODE==='sdk'){
        assert.equal(await page.locator('iframe[data-ymo-map-mode="embed"]').count(),0);
        if(scenario==='sdk-denied')await page.getByText('Chưa tải được bản đồ Google Maps.',{exact:true}).waitFor();
        else await page.locator('#ymo-booking-map [data-map-fixture="true"]').waitFor();
        assert.equal(sdkRequests,1,'No duplicate SDK request');
      }else{
        await page.locator('iframe[data-ymo-map-mode="embed"]').waitFor();
        await page.getByText('Bản đồ nhúng chỉ xem trước đường ô tô; tuyến đường và báo giá xe máy được tính riêng.',{exact:true}).waitFor();
        assert.equal(sdkRequests,scenario==='sdk-denied'?1:0,'Booking Embed works independently of denied SDK');
      }
      assert.deepEqual(errors,[]);
      results.push({scenario,status:'PASS',sdkRequests}); await context.close();
    }
    const context=await browser.newContext({viewport:{width:320,height:900}});
    const page=await context.newPage(); await page.goto(origin,{waitUntil:'networkidle'});
    for(const width of sizes){
      await page.setViewportSize({width,height:900});
      const layout=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth, cardHeight:document.querySelector('#ymo-home-booking').getBoundingClientRect().height,
        pins:[...document.querySelectorAll('#ymo-home-journey > div:first-child [role=button]')].map(e=>({width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height}))}));
      assert.equal(layout.overflow,false,`${width}px no overflow`);assert.ok(layout.pins.length===2&&layout.pins.every(p=>p.width>=44&&p.height>=44),`${width}px touch targets`);
      if(width>=1024)assert.ok(layout.cardHeight>=280&&layout.cardHeight<=300,`${width}px compact desktop booking card (${layout.cardHeight})`);
      results.push({width,status:'PASS',cardHeight:layout.cardHeight});
    }
    await context.close();
    fs.mkdirSync('.expo/places-evidence',{recursive:true});
    fs.writeFileSync('.expo/places-evidence/phase03-fallback-browser.json',JSON.stringify({mode:'synthetic-fixtures',results},null,2));
    console.log(JSON.stringify({mode:'synthetic-fixtures',results}));
  } finally { await browser.close(); }
})().catch(error=>{console.error(error.message);process.exitCode=1;});
