const {choose,fulfillPlace,pointFor,reset,attachRoute}=require('./fixtures/confirmed-places.cjs');
// Synthetic API only; run against local exported DEV-session-enabled web build.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.YMO_BROWSER_ORIGIN||'http://127.0.0.1:8082';
const {preview}=require('./fixtures/quotes.cjs');
const sdk=require('./fixtures/google-maps.cjs');
const api='https://ymo-be-devt.onrender.com';
const trackingSdk=process.env.YMO_TRACKING_FIXTURE_MODE==='sdk';
const trackingOsm=process.env.YMO_TRACKING_FIXTURE_MODE==='osm';
const iso=(n)=>new Date(n).toISOString();
const pickup={latitude:10.77,longitude:106.70}, destination={latitude:10.82,longitude:106.75};
const gps=(latitude,longitude,ttl=30000)=>{const n=Date.now();return {pickup,destination,snapshotAt:iso(n),driverPosition:{latitude,longitude,observedAt:iso(n-1000),expiresAt:iso(n+ttl)}};};
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,authorization','content-type':'application/json'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.YMO_BROWSER_EXECUTABLE,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844}});page.setDefaultTimeout(30000);
 let active=null, creates=0,cancels=0,ownerQuotes=0,details=0,osmTiles=0;
 const requestIds=new Set(),quoteIds=new Set();
 const bearer='fixture.header.signature',identity={issuer:'fixture',subject:'dev:fixture'};
 try{
  await page.route('https://tile.openstreetmap.org/**',r=>{assert.match(r.request().url(),/^https:\/\/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/);osmTiles++;return r.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jY18AAAAASUVORK5CYII=','base64')});});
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
   if(path.endsWith('/cancel')){assert(auth);cancels++;const cancelled={...active,status:'cancelled',version:active.version+1,paymentStatus:'cancelled',searchUntil:null,driver:null,tracking:null};active=null;return respond(200,cancelled);}
   if(active&&path.endsWith('/trips/'+active.id)){assert(auth);details++;return respond(200,active);}
   return respond(404,{});
  });
  await page.goto(origin+'/account',{waitUntil:'networkidle'});await page.waitForTimeout(750);await page.getByRole('button',{name:'Dùng tài khoản thử nghiệm'}).click();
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
  active={...active,status:'assigned',version:2,searchUntil:null,driver:{name:'Tài xế kiểm thử',rating:4.8,vehicleBrand:'Xe kiểm thử',vehicleColor:'Xanh',licensePlate:'FIXTURE'},tracking:gps(10.771,106.701)};
  await page.getByText('Tài xế đang đến đón bạn',{exact:true}).waitFor({timeout:20000});
  await page.getByText('FIXTURE',{exact:true}).waitFor();
  await page.getByText('Theo dõi tài xế',{exact:true}).waitFor();
  await page.getByText('GPS vừa cập nhật',{exact:true}).waitFor();
  if(trackingSdk){
    await page.waitForFunction(()=>window.__fixtureCircles?.some(c=>c.map&&c.options.fillColor==='#16805D'&&c.center.lat===10.771));
    const map=()=>page.evaluate(()=>window.__fixtureCircles.filter(c=>c.map&&c.options.fillColor==='#16805D').map(c=>c.center));
    const before=await map();assert.deepEqual(before,[{lat:10.771,lng:106.701}]);
    const bounds=await page.evaluate(()=>window.__lastMapBounds);assert.equal(bounds.north,10.771);assert.equal(bounds.south,10.77);
    await page.evaluate(()=>window.__mapFixture.handlers.dragstart());
    await page.getByRole('button',{name:'Theo dõi lại tài xế'}).waitFor();
    active={...active,tracking:gps(10.772,106.702,7000)};
    await page.getByRole('button',{name:'Kiểm tra trạng thái',exact:true}).click();
    await page.waitForFunction(()=>window.__fixtureCircles?.some(c=>c.map&&c.options.fillColor==='#16805D'&&c.center.lat===10.772));
    assert.deepEqual(await page.evaluate(()=>window.__lastMapBounds),bounds);
    await page.getByRole('button',{name:'Theo dõi lại tài xế'}).click();
    await page.waitForFunction(()=>window.__lastMapBounds.north===10.772);
    await page.getByText('Vị trí cũ đã hết hạn',{exact:true}).waitFor({timeout:15000});
    await page.waitForFunction(()=>!window.__fixtureCircles.some(c=>c.map&&c.options.fillColor==='#16805D'));
  }else if(trackingOsm){
    assert.equal(osmTiles,0);
    await page.getByRole('button',{name:'Xem vị trí tài xế',exact:true}).click();
    const map=page.locator('[data-ymo-raw-driver-map=osm]');
    await map.waitFor();
    await map.locator('.leaflet-tile-loaded').first().waitFor();
    await map.getByText('OpenStreetMap',{exact:true}).waitFor();
    const marker=map.locator('.leaflet-overlay-pane path');
    await marker.waitFor();assert(osmTiles>0);
    const before=await marker.getAttribute('d');assert(before);
    await marker.evaluate(el=>el.dataset.fixtureMarker='existing');
    active={...active,tracking:gps(10.7713,106.7013,8000)};
    // The normal REST poll must move the same marker without opening a Google map.
    await page.waitForFunction(prev=>document.querySelector('[data-ymo-raw-driver-map=osm] .leaflet-overlay-pane path')?.getAttribute('d')!==prev,before);
    assert.equal(await marker.getAttribute('data-fixture-marker'),'existing');
    await page.getByText('Đang chờ GPS mới từ tài xế.',{exact:true}).waitFor({timeout:20000});
    assert.equal(await map.count(),0);
    const tilesAtClose=osmTiles;
    await page.getByRole('button',{name:'Đóng',exact:true}).click();
    assert.equal(osmTiles,tilesAtClose);
  }else{
    assert.equal(osmTiles,0);
    await page.getByText('Bản đồ Google nhúng chưa hỗ trợ marker tài xế trực tiếp. Trạng thái và GPS vẫn tự cập nhật.',{exact:true}).waitFor();
    assert.equal(await page.locator('#ymo-trip-tracking [data-ymo-map-mode=sdk]').count(),0);
  }
  active={...active,status:'arrived',version:3,tracking:gps(10.77,106.70)};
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
  console.log('Tracking browser fixture PASS: '+(trackingSdk?'SDK':trackingOsm?'OSM':'Embed')+' polling, unmatched, retry, assigned GPS, arrived, stale snapshot, cancel.');
 }catch(error){console.error('Fixture page:',await page.locator('body').innerText().catch(()=>''));throw error;}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
