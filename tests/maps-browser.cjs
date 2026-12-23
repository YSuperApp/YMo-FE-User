// SDK/GPS fixtures only. Passing this does not prove real Google or native device behavior.
const { chromium } = require(process.env.YMO_PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'); const assert = require('node:assert/strict');
const sdk = require('./fixtures/google-maps.cjs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});const result={mode:'intercepted-sdk-and-location-fixtures',liveGoogleRequests:0,checks:[]};
 try {
  for(const scenario of ['denied','granted','network-failure','timeout','unavailable']){
   const context=await browser.newContext({viewport:{width:390,height:844}}); const page=await context.newPage();page.setDefaultTimeout(20000);
   await context.addInitScript(({deny,scenario})=>{
    window.__fixtureGeoCalls=0;
    navigator.permissions.query=async()=>({state:deny?'denied':'granted',addEventListener(){},removeEventListener(){}});
    if(scenario==='timeout'){const original=setTimeout;window.setTimeout=(fn,ms,...args)=>original(fn,ms===15000?150:ms,...args);}
    navigator.geolocation.getCurrentPosition=(success,error)=>{window.__fixtureGeoCalls++;if(scenario==='timeout')return;if(scenario==='unavailable'){setTimeout(()=>error({code:2,message:'fixture unavailable'}),0);return;}setTimeout(()=>deny?error({code:1,message:'fixture denied'}):success({coords:{latitude:10.7769,longitude:106.7009,accuracy:10,altitude:null,altitudeAccuracy:null,heading:null,speed:null},timestamp:Date.now()}),0);};
   },{deny:['denied','network-failure'].includes(scenario),scenario});
   await context.route('https://maps.googleapis.com/**', route=>scenario==='network-failure'?route.abort():route.fulfill({contentType:'application/javascript',body:sdk}));
   await page.goto((process.env.YMO_BROWSER_ORIGIN || 'http://localhost:8086') + '/booking',{waitUntil:'domcontentloaded'});
   await page.locator('#ymo-booking-map').waitFor();
    await page.locator('[data-ymo-map-mode]').first().waitFor();
    if (await page.locator('[data-ymo-map-mode="embed"]').count()) throw new Error('SDK harness requires EXPO_PUBLIC_GOOGLE_MAPS_WEB_MODE=sdk on the test server; use maps-embed-browser.cjs for Embed mode.');
   await page.waitForFunction(()=>{const el=document.querySelector('#ymo-booking-map');return !!el&&!el.textContent.includes('Đang tải bản đồ');});
   assert.equal(await page.evaluate(()=>window.__fixtureGeoCalls),0);
   if(scenario==='network-failure')await page.getByText('Chưa tải được bản đồ. Bạn vẫn có thể nhập địa chỉ.',{exact:true}).waitFor();
   else assert.ok(await page.locator('[data-map-fixture="true"]').count());
   if(scenario==='granted'){
    await page.evaluate(()=>window.__mapFixture.handlers.click({latLng:{lat:()=>10.78,lng:()=>106.71}}));
    await page.getByText('Điểm trên bản đồ chưa phải điểm đón.',{exact:true}).waitFor();result.checks.push('map-click-marker-fixture');
   }
   await page.getByRole('button',{name:'Hiển thị vị trí của tôi',exact:true}).click();
   if(scenario==='granted'){
    await page.getByText('Đã lấy được vị trí. Điểm đón chưa thay đổi.',{exact:true}).waitFor();assert(await page.evaluate(()=>window.__circleCount>0));
   } else if(['timeout','unavailable'].includes(scenario)){
    await page.getByText('Chưa lấy được vị trí. Bạn có thể thử lại hoặc nhập địa chỉ.',{exact:true}).waitFor();
    assert.equal(await page.getByRole('button',{name:'Hiển thị vị trí của tôi',exact:true}).isDisabled(),false);
   } else await page.getByText(/Chưa có quyền vị trí/).waitFor();
   await page.getByText('Trường Sĩ quan Lục quân 2',{exact:true}).waitFor();
   result.checks.push(scenario+'-fallback-and-draft-unchanged');
   await page.getByRole('button',{name:'Chỉnh sửa điểm đón và điểm đến',exact:true}).click();
   await page.getByRole('combobox',{name:'Điểm đón mới',exact:true}).fill('Bến xe Miền Đông');
   await page.getByRole('button',{name:'Lưu hành trình',exact:true}).click();
   await page.getByText('Bến xe Miền Đông',{exact:true}).waitFor();result.checks.push(scenario+'-manual-address-edit');
   for(const width of [320,768,1024,1440]){await page.setViewportSize({width,height:1000});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
   result.checks.push(scenario+'-four-responsive-widths');
   await context.close();
  }
  result.status='PASS';
 }catch(error){result.status='FAIL';result.failure=error.message.replace(/AIza[A-Za-z0-9_-]+/g,'[REDACTED]').slice(0,300);process.exitCode=1;}
 finally{await browser.close();fs.writeFileSync('.expo/maps-fixture-result.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));}
})();
