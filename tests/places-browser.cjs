// Synthetic API/GPS fixtures only. Does not establish live Google/API availability.
const {chromium}=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
const origin=process.env.YMO_BROWSER_ORIGIN||'http://localhost:8081';
const homeIntegrated=process.env.YMO_TEST_HOME_PLACES==='true';
const evidence=process.env.YMO_PLACES_EVIDENCE_DIR||'.expo/places-evidence';
const mapMode=process.env.YMO_BROWSER_MAP_MODE==='sdk'?'sdk':'embed';
(async()=>{const browser=await chromium.launch({...(process.env.YMO_BROWSER_EXECUTABLE?{executablePath:process.env.YMO_BROWSER_EXECUTABLE}:{channel:'chrome'}),headless:true});const results=[];
try{for(const width of [320,360,768,1024,1440]){
 const context=await browser.newContext({viewport:{width,height:980}});const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];let searchCalls=0,detailCalls=0,reverseCalls=0,gpsReverseCalls=0;const searchQueries=[];
 page.on('pageerror',error=>errors.push(error.message));
 await context.addInitScript(()=>{navigator.permissions.query=async()=>({state:'granted',addEventListener(){},removeEventListener(){}});navigator.geolocation.getCurrentPosition=success=>setTimeout(()=>success({coords:{latitude:10.9,longitude:106.8,accuracy:10,altitude:null,altitudeAccuracy:null,heading:null,speed:null},timestamp:Date.now()}),0);});
 await context.route('https://www.google.com/maps/embed**',route=>route.fulfill({contentType:'text/html',body:'<p>Google map test fixture</p>'}));
 await context.route('https://maps.googleapis.com/**',route=>route.fulfill({contentType:'application/javascript',body:require('./fixtures/google-maps.cjs')}));
 await context.route('**/api/customer/quotes/preview',route=>route.fulfill({status:route.request().method()==='OPTIONS'?204:200,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type','Content-Type':'application/json'},body:route.request().method()==='OPTIONS'?'':'{"route":null,"quotes":[],"fareStatus":"no-route"}'}));
await context.route('**/api/customer/places/**',async route=>{const request=route.request();const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type','Content-Type':'application/json'};if(request.method()==='OPTIONS')return route.fulfill({status:204,headers});assert.equal(request.method(),'POST');assert.equal(new URL(request.url()).search,'');const input=request.postDataJSON();
  if(request.url().endsWith('/autocomplete')){searchCalls++;searchQueries.push(input.query);const pickup=input.query.startsWith('Bế');return route.fulfill({headers,body:JSON.stringify({suggestions:[{placeId:pickup?'pickup':'destination',label:pickup?'Bến xe thử nghiệm':'Sân bay thử nghiệm'}]})});}
  if(request.url().endsWith('/details')){detailCalls++;return route.fulfill({headers,body:JSON.stringify({placeId:input.placeId,address:'Địa chỉ thử nghiệm',latitude:input.placeId==='pickup'?10.8:10.82,longitude:input.placeId==='pickup'?106.7:106.72})});}
  if(input.latitude===10.9 && input.longitude===106.8){gpsReverseCalls++;return route.fulfill({headers,body:JSON.stringify({location:{placeId:'gps-fixture',address:'Địa chỉ tham chiếu GPS thử nghiệm',latitude:10.90001,longitude:106.80001}})});}
  reverseCalls++;
  if(reverseCalls===1) return route.fulfill({headers,body:JSON.stringify({location:{placeId:'reverse-fixture',address:'Địa chỉ chọn trên bản đồ',latitude:10.83001,longitude:106.73001}})});
  return route.fulfill({status:503,headers,body:JSON.stringify({code:'PLACES_UNAVAILABLE'})});
 });
 await page.goto(origin+(homeIntegrated?'/':'/booking'),{waitUntil:'networkidle',timeout:45000});
 if(!homeIntegrated)await page.getByRole('button',{name:'Chỉnh sửa điểm đón và điểm đến',exact:true}).click();
 const pickup=page.getByRole('combobox',{name:homeIntegrated?'Điểm đón':'Điểm đón mới',exact:true});const destination=page.getByRole('combobox',{name:homeIntegrated?'Điểm đến':'Điểm đến mới',exact:true});
 if(homeIntegrated){
  await page.getByRole('button',{name:'Dùng vị trí hiện tại cho điểm đón',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('input[aria-label="Điểm đón"]').value==='Vị trí hiện tại');
  assert.equal(await page.getByRole('button',{name:'Dùng tọa độ vị trí đã chọn',exact:true}).count(),0);
  assert.equal(await page.getByText('Đã lấy tọa độ nhưng chưa tra được tên địa chỉ.',{exact:true}).count(),0);
  await page.getByRole('button',{name:'Dùng vị trí hiện tại cho điểm đến',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('input[aria-label="Điểm đến"]').value==='Vị trí hiện tại');
  assert.equal(reverseCalls,0,'Both homepage GPS fields work without reverse geocoding');
 }
 const geometry=async()=>({pickup:await pickup.boundingBox(),destination:await destination.boundingBox(),submit:homeIntegrated?await page.locator('#ymo-home-submit').boundingBox():null});
 const baseline=await geometry();
 const assertStable=async(field)=>{const now=await geometry();for(const key of Object.keys(baseline)){if(!baseline[key])continue;for(const prop of ['x','y','width','height'])assert.ok(Math.abs(now[key][prop]-baseline[key][prop])<=1,key+' '+prop+' shifted');}
 const popup=page.getByRole('listbox');const box=await popup.boundingBox(),anchor=await field.boundingBox();assert.ok(box.y>=anchor.y+anchor.height-1&&box.y<=anchor.y+anchor.height+35,'Popup is anchored below input');};
 await pickup.fill('Bế');await page.getByRole('option',{name:'Bến xe thử nghiệm',exact:true}).waitFor();await assertStable(pickup);await pickup.fill('Bến');await page.getByRole('option',{name:'Bến xe thử nghiệm',exact:true}).waitFor();await pickup.press('ArrowDown');await pickup.press('Enter');await assert.doesNotReject(()=>page.waitForFunction(label=>document.querySelector('input[aria-label="'+label+'"]').value==='Bến xe thử nghiệm',homeIntegrated?'Điểm đón':'Điểm đón mới'));
 await destination.fill('Sân');await page.getByRole('option',{name:'Sân bay thử nghiệm',exact:true}).waitFor();await assertStable(destination);await page.getByRole('option',{name:'Sân bay thử nghiệm',exact:true}).click();await page.waitForFunction(label=>document.querySelector('input[aria-label="'+label+'"]').value==='Sân bay thử nghiệm',homeIntegrated?'Điểm đến':'Điểm đến mới');assert.equal(detailCalls,2,'Each selection makes one details call');assert.ok(searchQueries.includes('Bế')&&searchQueries.includes('Bến'),'Autocomplete updates while typing');
 if(homeIntegrated){await page.getByRole('button',{name:'Đổi điểm đón và điểm đến',exact:true}).click();assert.equal(await pickup.inputValue(),'Sân bay thử nghiệm');await page.getByRole('button',{name:'Đổi điểm đón và điểm đến',exact:true}).click();
 await page.locator('#ymo-home-submit').click();}else await page.getByRole('button',{name:'Lưu hành trình',exact:true}).click();await page.locator('#ymo-booking-addresses').waitFor();assert.match(await page.locator('#ymo-booking-addresses').innerText(),/Bến xe thử nghiệm/);assert.match(await page.locator('#ymo-booking-addresses').innerText(),/Sân bay thử nghiệm/);assert.equal(await page.locator('#ymo-selected-stops').count(),0);assert.equal(page.url(),origin+'/booking');
 await page.locator('[data-ymo-map-mode="'+mapMode+'"]').waitFor();
 if(mapMode==='sdk'){
  await page.waitForFunction(()=>!!window.__lastMapBounds);const bounds=await page.evaluate(()=>window.__lastMapBounds);assert.deepEqual(bounds,{north:10.82,south:10.8,east:106.72,west:106.7});
  assert.equal(await page.locator('iframe[data-ymo-map-mode="embed"]').count(),0);
 }else{
  const params=new URL(await page.locator('#ymo-booking-map iframe').getAttribute('src')).searchParams;
  assert.equal(params.get('origin'),'place_id:pickup');
  assert.equal(params.get('destination'),'place_id:destination');
 }
 await page.getByRole('button',{name:'Chỉnh sửa điểm đón và điểm đến',exact:true}).click();await page.getByRole('combobox',{name:'Điểm đón mới',exact:true}).fill('Địa chỉ nhập tay');await page.getByRole('heading',{name:'Chỉnh sửa hành trình',exact:true}).click(); await page.getByRole('listbox').waitFor({state:'hidden'});await page.getByRole('button',{name:'Lưu hành trình',exact:true}).click();assert.match(await page.locator('#ymo-booking-addresses').innerText(),/Địa chỉ nhập tay/);
 await page.getByRole('button',{name:'Chỉnh sửa điểm đón và điểm đến',exact:true}).click();await page.getByRole('button',{name:'Dùng vị trí hiện tại cho điểm đón',exact:true}).click();await page.waitForFunction(()=>document.querySelector('input[aria-label="Điểm đón mới"]').value==='Vị trí hiện tại');assert.equal(await page.getByRole('button',{name:'Dùng tọa độ vị trí đã chọn',exact:true}).count(),0);assert.equal(gpsReverseCalls,0,'GPS selection itself must not depend on reverse geocoding');await page.getByRole('button',{name:'Lưu hành trình',exact:true}).click();await page.locator('#ymo-booking-addresses').getByText('Địa chỉ tham chiếu GPS thử nghiệm',{exact:true}).waitFor();assert.equal(gpsReverseCalls,1,'Confirmed GPS gets one display-only address lookup');
 {
  // Picker and authoritative route preview use the same SDK, with separate map instances.
  await page.getByRole('button',{name:'Chỉnh sửa điểm đón và điểm đến',exact:true}).click();
  await page.getByRole('button',{name:'Chọn điểm đến trên bản đồ',exact:true}).click();
  await page.locator('[data-map-fixture="true"]').last().click({position:{x:100,y:100}});
  await page.getByRole('button',{name:'Xác nhận vị trí trên bản đồ',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('input[aria-label="Điểm đến mới"]').value==='Địa chỉ chọn trên bản đồ');
  await page.getByRole('button',{name:'Lưu hành trình',exact:true}).click();
  assert.match(await page.locator('#ymo-booking-addresses').innerText(),/Địa chỉ chọn trên bản đồ/);
  if(mapMode==='sdk')await page.waitForFunction(()=>window.__lastMapBounds?.south===10.83&&window.__lastMapBounds?.west===106.73);
  else await page.waitForFunction(()=>new URL(document.querySelector('#ymo-booking-map iframe').src).searchParams.get('destination')==='10.83,106.73');
  await page.getByRole('button',{name:'Chỉnh sửa điểm đón và điểm đến',exact:true}).click();
  await page.getByRole('button',{name:'Chọn điểm đến trên bản đồ',exact:true}).click();
  await page.locator('[data-map-fixture="true"]').last().click({position:{x:100,y:100}});
  await page.getByRole('button',{name:'Xác nhận vị trí trên bản đồ',exact:true}).click();
  await page.getByRole('button',{name:'Dùng tọa độ vị trí đã chọn',exact:true}).click();
  await page.getByRole('button',{name:'Lưu hành trình',exact:true}).click();
  assert.match(await page.locator('#ymo-booking-addresses').innerText(),/Điểm đến trên bản đồ/);
  assert.equal(reverseCalls,2);
 }
 // Return to Home: the existing pin glyphs are actual map-picker actions.
 await page.getByRole('button',{name:'Quay lại',exact:true}).click();
 await page.getByRole('button',{name:'Chọn điểm đón trên bản đồ',exact:true}).click();
 await page.locator('[data-map-fixture="true"]').last().waitFor();
 await page.getByRole('button',{name:'Đóng',exact:true}).click();
 assert.equal(reverseCalls,2,'Closing a picker performs no reverse lookup');assert.equal(gpsReverseCalls,1,'Map edits do not trigger repeated GPS lookups');
 assert.ok((await page.getByRole('button',{name:'Chọn điểm đón trên bản đồ',exact:true}).boundingBox()).width>=44);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'No horizontal overflow');assert.deepEqual(errors,[]);
 fs.mkdirSync(evidence,{recursive:true});await page.screenshot({path:path.join(evidence,'places-'+mapMode+'-'+width+'.png')});results.push({width,searchCalls,detailCalls,reverseCalls,passed:true});await context.close();
}fs.writeFileSync(path.join(evidence,'places-browser-'+mapMode+'.json'),JSON.stringify({mode:'synthetic-api-gps-fixtures',liveGoogle:false,results},null,2));console.log(JSON.stringify({mode:'synthetic-api-gps-fixtures',results}));}finally{await browser.close();}})().catch(error=>{console.error(error.message);process.exitCode=1;});
