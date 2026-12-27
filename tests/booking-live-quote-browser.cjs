// Opt-in live DEV acceptance. Exactly one quote pair for two public landmarks, plus
// one autocomplete/details selection and one optional GPS-label reverse lookup. Never logs tokens or places a ride.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
if(process.env.YMO_APPROVED_LIVE_QUOTES!=='true')throw Error('Live provider usage requires explicit approval; run synthetic tests otherwise.');
const origin=process.env.YMO_BROWSER_ORIGIN||'https://ymo-fe-user.vercel.app';
const gps={latitude:10.84077,longitude:106.81004}; // Public FPT campus reference, not user location.
const fareText=n=>new Intl.NumberFormat('vi-VN').format(n)+' đ';
(async()=>{
 const proxy=process.env.YMO_TEST_PROXY ? new URL(process.env.YMO_TEST_PROXY) : null;
 const browser=await chromium.launch({headless:true,
  ...(process.env.YMO_BROWSER_EXECUTABLE?{executablePath:process.env.YMO_BROWSER_EXECUTABLE}:{channel:'chrome'}),
  ...(proxy?{proxy:{server:proxy.protocol+'//'+proxy.host,bypass:'localhost,127.0.0.1',...(proxy.username?{username:decodeURIComponent(proxy.username),password:decodeURIComponent(proxy.password)}:{})}}:{})
 });
 try{
  const context=await browser.newContext({viewport:{width:1440,height:950}});
  const page=await context.newPage();page.setDefaultTimeout(50000);
  // Optional test-only transport bridge when the managed browser proxy cannot reach
  // the local Expo server. Requests are forwarded to the real DEV API via Node's
  // configured network proxy; preserve actual status/body/CORS, never synthesize fares.
  if(process.env.YMO_LIVE_QUOTE_RELAY==='true'){
   assert.ok(['localhost','127.0.0.1'].includes(new URL(origin).hostname),'Relay is local build acceptance only');
   const paths=new Set(['/api/customer/quotes/preview','/api/customer/places/autocomplete','/api/customer/places/details','/api/customer/places/reverse']);
   await context.route('https://ymo-be-devt.onrender.com/api/customer/**',async route=>{
    const r=route.request(),url=new URL(r.url());
    assert.ok(paths.has(url.pathname),'Only scoped read-only preview/lookup endpoints may be relayed');
    const h=r.headers();
    const forwarded={'Origin':new URL(origin).origin};
    for(const name of ['content-type','access-control-request-method','access-control-request-headers']){
     if(h[name])forwarded[name]=h[name];
    }
    const response=await fetch(url,{method:r.method(),headers:forwarded,...(r.method()==='POST'?{body:r.postData()}:{ }),signal:AbortSignal.timeout(48000),redirect:'error'});
    const responseHeaders={};
    for(const name of ['content-type','access-control-allow-origin','access-control-allow-methods','access-control-allow-headers','cache-control']){
     const v=response.headers.get(name);if(v)responseHeaders[name]=v;
    }
    return route.fulfill({status:response.status,headers:responseHeaders,body:Buffer.from(await response.arrayBuffer())});
   });
  }
  const requests=[],errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',r=>{if(r.method()==='POST'&&r.url().endsWith('/api/customer/quotes/preview'))requests.push(r.postDataJSON());});
  await context.addInitScript(point=>{
   navigator.permissions.query=async()=>({state:'granted',addEventListener(){},removeEventListener(){}});
   navigator.geolocation.getCurrentPosition=success=>setTimeout(()=>success({coords:{...point,accuracy:8,altitude:null,altitudeAccuracy:null,heading:null,speed:null},timestamp:Date.now()}),0);
  },gps);
  if(process.env.YMO_LIVE_EMBED!=='true')await context.route('https://www.google.com/maps/embed**',r=>r.fulfill({contentType:'text/html',body:'<p>Embed isolated (live quote test)</p>'}));
  await page.goto(origin,{waitUntil:'domcontentloaded',timeout:45000});
  await page.getByRole('button',{name:'Dùng vị trí hiện tại cho điểm đón',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('input[aria-label="Điểm đón"]')?.value==='Vị trí hiện tại');
  await page.getByRole('combobox',{name:'Điểm đến',exact:true}).fill('Đại học Tôn Đức Thắng, TP.HCM');
  const option=page.getByRole('option',{name:/Đại học Tôn Đức Thắng.*(Hồ Chí Minh|HCM|Quận 7|Tân Phong|Nguyễn Hữu Thọ)/i}).first();
  const chosenLabel=await option.getAttribute('aria-label');
  const detailPromise=page.waitForResponse(r=>r.url().endsWith('/api/customer/places/details')&&r.request().method()==='POST');
  await option.click();
  const detail=await detailPromise;assert.equal(detail.status(),200);
  const {latitude,longitude}=await detail.json();
  // HCMC campus vicinity only: avoid accepting another city in a live test.
  assert.ok(latitude>10.6&&latitude<10.9&&longitude>106.5&&longitude<106.9);
  await page.waitForFunction(label=>document.querySelector('input[aria-label="Điểm đến"]')?.value===label && !document.querySelector('[role="listbox"]'),chosenLabel);
  const results=Promise.all(['TWO_WHEELER','DRIVE'].map(mode=>page.waitForResponse(r=>r.url().endsWith('/api/customer/quotes/preview')&&r.request().method()==='POST'&&r.request().postDataJSON().travelMode===mode,{timeout:55000}).then(async response=>{
   assert.equal(response.status(),200,mode+' real server status');
   const body=await response.json();assert.equal(body.fareStatus,'available',mode);
   return {mode,route:{distanceMeters:body.route.distanceMeters,durationSeconds:body.route.durationSeconds},
    fares:body.quotes.map(q=>({serviceId:q.serviceId,amount:q.amount}))};
  })));
  await page.getByRole('button',{name:'Đặt xe ngay',exact:true}).click();
  await page.waitForURL('**/booking');
  const responses=await results;
  const fares=Object.fromEntries(responses.flatMap(result=>result.fares.map(f=>[f.serviceId,f.amount])));
  assert.deepEqual(Object.keys(fares).sort(),['car4','car7','motorbike']);
  const labels={motorbike:'Xe máy',car4:'Ô tô 4 chỗ',car7:'Ô tô 7 chỗ'};
  for(const id of Object.keys(fares)){
   const row=page.getByRole('radio',{name:new RegExp('^'+labels[id]+',.*'+fareText(fares[id]).replaceAll('.','\\.'))});
   await row.waitFor();
  }
  assert.equal(await page.getByRole('radio',{name:/^Xe máy,/}).getAttribute('aria-checked'),'true');
  assert.equal(await page.getByTestId('booking-total').innerText(),fareText(fares.motorbike));
  for(const id of ['car4','car7','motorbike']){
   await page.getByRole('radio',{name:new RegExp('^'+labels[id]+',')}).click();
   await page.waitForFunction(expected=>document.querySelector('[data-testid="booking-total"]')?.textContent===expected,fareText(fares[id]));
  }
  assert.deepEqual(requests.map(r=>r.travelMode).sort(),['DRIVE','TWO_WHEELER']);
  for(const request of requests){assert.deepEqual(request.origin,gps);assert.deepEqual(request.destination,{latitude,longitude});}
  assert.equal(await page.locator('#ymo-selected-stops').count(),0);
  const params=new URL(await page.locator('#ymo-booking-map iframe').getAttribute('src')).searchParams;
  assert.equal(params.get('origin'),'10.84077,106.81004');
  const label=page.getByText(/Địa chỉ tham chiếu cho vị trí GPS đã chọn|Chưa xác minh tên đường GPS/);
  await label.waitFor();
  const addressStatus=(await label.innerText()).startsWith('Chưa xác minh')?'reverse-unavailable':'reference-address';
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({status:'PASS',origin,fares,responses,quoteRequests:requests.length,addressStatus,transport:process.env.YMO_LIVE_QUOTE_RELAY==='true'?'real-api-local-test-relay':'browser-network',noRideCreated:true}));
 }finally{await browser.close();}
})().catch(e=>{console.error(String(e.message).replace(/([?&](?:key|token)=)[^&\s]+/gi,'$1[redacted]'));process.exitCode=1});
