// Synthetic API/GPS fixtures only. Does not establish live Google/API availability.
const {chromium}=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
const origin=process.env.YMO_BROWSER_ORIGIN||'http://localhost:8081';
const homeIntegrated=process.env.YMO_TEST_HOME_PLACES==='true';
const evidence=process.env.YMO_PLACES_EVIDENCE_DIR||'.expo/places-evidence';
const mapMode=process.env.YMO_BROWSER_MAP_MODE||'embed';
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});const results=[];
try{for(const width of [320,768,1440]){
 const context=await browser.newContext({viewport:{width,height:980}});const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];let searchCalls=0,detailCalls=0;
 page.on('pageerror',error=>errors.push(error.message));
 await context.addInitScript(()=>{navigator.permissions.query=async()=>({state:'granted',addEventListener(){},removeEventListener(){}});navigator.geolocation.getCurrentPosition=success=>setTimeout(()=>success({coords:{latitude:10.9,longitude:106.8,accuracy:10,altitude:null,altitudeAccuracy:null,heading:null,speed:null},timestamp:Date.now()}),0);});
 await context.route('https://www.google.com/maps/embed?*',route=>route.fulfill({contentType:'text/html',body:'<p>Google map test fixture</p>'}));
 await context.route('https://maps.googleapis.com/**',route=>route.fulfill({contentType:'application/javascript',body:require('./fixtures/google-maps.cjs')}));
 await context.route('**/api/customer/places/**',async route=>{const request=route.request();const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type','Content-Type':'application/json'};if(request.method()==='OPTIONS')return route.fulfill({status:204,headers});assert.equal(request.method(),'POST');assert.equal(new URL(request.url()).search,'');const input=request.postDataJSON();
  if(request.url().endsWith('/autocomplete')){searchCalls++;const pickup=input.query.includes('Bến');return route.fulfill({headers,body:JSON.stringify({suggestions:[{placeId:pickup?'pickup':'destination',label:pickup?'Bến xe thử nghiệm':'Sân bay thử nghiệm'}]})});}
  if(request.url().endsWith('/details')){detailCalls++;return route.fulfill({headers,body:JSON.stringify({placeId:input.placeId,address:'Địa chỉ thử nghiệm',latitude:input.placeId==='pickup'?10.8:10.82,longitude:input.placeId==='pickup'?106.7:106.72})});}
  return route.fulfill({status:503,headers,body:JSON.stringify({code:'PLACES_UNAVAILABLE'})});
 });
 await page.goto(origin+(homeIntegrated?'/':'/booking'),{waitUntil:'networkidle',timeout:45000});
 if(!homeIntegrated)await page.getByRole('button',{name:'Chỉnh sửa điểm đón và điểm đến',exact:true}).click();
 const pickup=page.getByRole('combobox',{name:homeIntegrated?'Điểm đón':'Điểm đón mới',exact:true});const destination=page.getByRole('combobox',{name:homeIntegrated?'Điểm đến':'Điểm đến mới',exact:true});
 await pickup.fill('Bến');await page.getByRole('option',{name:'Bến xe thử nghiệm',exact:true}).waitFor();await pickup.press('ArrowDown');await pickup.press('Enter');await assert.doesNotReject(()=>page.waitForFunction(label=>document.querySelector('input[aria-label="'+label+'"]').value==='Bến xe thử nghiệm',homeIntegrated?'Điểm đón':'Điểm đón mới'));
 await destination.fill('Sân');await page.getByRole('option',{name:'Sân bay thử nghiệm',exact:true}).click();await page.waitForFunction(label=>document.querySelector('input[aria-label="'+label+'"]').value==='Sân bay thử nghiệm',homeIntegrated?'Điểm đến':'Điểm đến mới');assert.equal(detailCalls,2,'Each selection makes one details call');
 if(homeIntegrated){await page.getByRole('button',{name:'Đổi điểm đón và điểm đến',exact:true}).click();assert.equal(await pickup.inputValue(),'Sân bay thử nghiệm');await page.getByRole('button',{name:'Đổi điểm đón và điểm đến',exact:true}).click();
 await page.locator('#ymo-home-submit').click();}else await page.getByRole('button',{name:'Lưu hành trình',exact:true}).click();await page.locator('#ymo-selected-stops').waitFor();assert.match(await page.locator('#ymo-selected-stops').innerText(),/Điểm đón đã chọn/);assert.match(await page.locator('#ymo-selected-stops').innerText(),/Điểm đến đã chọn/);assert.equal(page.url(),origin+'/booking');
 assert.ok(await page.locator('[data-ymo-map-mode="'+mapMode+'"]').count(),'Expected map mode');
 if(mapMode==='sdk'){await page.waitForFunction(()=>!!window.__lastMapBounds);const bounds=await page.evaluate(()=>window.__lastMapBounds);assert.deepEqual(bounds,{north:10.82,south:10.8,east:106.72,west:106.7});}
 else await page.getByText('Chưa thể hiển thị các điểm đã chọn trên bản đồ này.',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Chỉnh sửa điểm đón và điểm đến',exact:true}).click();await page.getByRole('combobox',{name:'Điểm đón mới',exact:true}).fill('Địa chỉ nhập tay');await page.getByRole('button',{name:'Lưu hành trình',exact:true}).click();assert.doesNotMatch(await page.locator('#ymo-selected-stops').innerText(),/Điểm đón đã chọn/);
 await page.getByRole('button',{name:'Chỉnh sửa điểm đón và điểm đến',exact:true}).click();await page.getByRole('button',{name:'Dùng vị trí hiện tại cho điểm đón',exact:true}).click();await page.getByRole('button',{name:'Dùng tọa độ vị trí đã chọn',exact:true}).click();await page.getByRole('button',{name:'Lưu hành trình',exact:true}).click();assert.match(await page.locator('#ymo-selected-stops').innerText(),/Điểm đón đã chọn: Vị trí hiện tại/);
 if(mapMode==='sdk'){
  await page.getByRole('button',{name:'Chỉnh sửa điểm đón và điểm đến',exact:true}).click();
  await page.getByRole('button',{name:'Chọn điểm đến trên bản đồ',exact:true}).click();
  await page.locator('[data-map-fixture="true"]').last().click({position:{x:100,y:100}});
  await page.getByRole('button',{name:'Xác nhận vị trí trên bản đồ',exact:true}).click();
  await page.getByRole('button',{name:'Dùng tọa độ vị trí đã chọn',exact:true}).click();
  await page.getByRole('button',{name:'Lưu hành trình',exact:true}).click();
  assert.match(await page.locator('#ymo-selected-stops').innerText(),/Điểm đến đã chọn: Điểm đến trên bản đồ/);
 }
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'No horizontal overflow');assert.deepEqual(errors,[]);
 fs.mkdirSync(evidence,{recursive:true});await page.screenshot({path:path.join(evidence,'places-'+mapMode+'-'+width+'.png')});results.push({width,searchCalls,detailCalls,passed:true});await context.close();
}fs.writeFileSync(path.join(evidence,'places-browser-'+mapMode+'.json'),JSON.stringify({mode:'synthetic-api-gps-fixtures',liveGoogle:false,results},null,2));console.log(JSON.stringify({mode:'synthetic-api-gps-fixtures',results}));}finally{await browser.close();}})().catch(error=>{console.error(error.message);process.exitCode=1;});
