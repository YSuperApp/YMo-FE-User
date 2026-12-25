const {attachRoute,choose,destination}=require('./fixtures/confirmed-places.cjs');
// Synthetic regression: slow quotes, exact GPS coordinates and optional reverse address.
// No live provider calls or trips. Use booking-live-quote-browser.cjs for real DEV quote acceptance.
const {chromium}=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const {headers,preview}=require('./fixtures/quotes.cjs');
const origin=process.env.YMO_BROWSER_ORIGIN||'http://localhost:8082';
const gps={latitude:10.84077,longitude:106.81004};
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.YMO_BROWSER_EXECUTABLE?{executablePath:process.env.YMO_BROWSER_EXECUTABLE}:{channel:'chrome'})});
 try{
  const results=[];
  for(const scenario of ['slow-success','reverse-unavailable']){
   const context=await browser.newContext({viewport:{width:scenario==='slow-success'?390:1440,height:940}});
   const page=await context.newPage();page.setDefaultTimeout(25000);
   const errors=[],quotes=[],reverseCalls=[];let settled=0;
   page.on('pageerror',e=>errors.push(e.message));
   await context.addInitScript(point=>{
    navigator.permissions.query=async()=>({state:'granted',addEventListener(){},removeEventListener(){}});
    navigator.geolocation.getCurrentPosition=success=>setTimeout(()=>success({coords:{...point,accuracy:8,altitude:null,altitudeAccuracy:null,heading:null,speed:null},timestamp:Date.now()}),0);
   },gps);
   await context.route('https://www.google.com/maps/embed**',r=>r.fulfill({contentType:'text/html',body:'<p>Embed fixture</p>'}));
   await context.route('https://maps.googleapis.com/**',r=>r.abort());
   await context.route('**/api/customer/quotes/preview',async r=>{
    if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
    const body=r.request().postDataJSON();quotes.push(body);
    const mode=body.travelMode;
    if(scenario==='slow-success'&&mode==='DRIVE')await new Promise(resolve=>setTimeout(resolve,13000));
    settled++;
    await r.fulfill({status:200,headers,body:JSON.stringify(attachRoute(preview(mode,mode==='DRIVE'?4200:6000,mode==='DRIVE'?600:800),body,mode))});
   });
   await context.route('**/api/customer/places/**',async r=>{
    if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
    if(r.request().url().endsWith('/autocomplete'))return r.fulfill({status:200,headers,body:JSON.stringify({suggestions:[{placeId:'dest',label:'Điểm đến thử'}]})});
    if(r.request().url().endsWith('/details'))return r.fulfill({status:200,headers,body:JSON.stringify({placeId:'dest',address:'Điểm đến thử',...destination})});
    assert.ok(r.request().url().endsWith('/reverse'));assert.equal(settled,2,'GPS label waits for fare previews');
    reverseCalls.push(r.request().postDataJSON());assert.deepEqual(reverseCalls[0],gps);
    const body=scenario==='slow-success'?{location:{placeId:'fixture-nearby',address:'Địa chỉ tham chiếu thử nghiệm',latitude:10.9,longitude:106.9}}:{code:'PLACES_UNAVAILABLE'};
    return r.fulfill({status:scenario==='slow-success'?200:503,headers,body:JSON.stringify(body)});
   });
   await page.goto(origin,{waitUntil:'networkidle'});
   await page.getByRole('button',{name:'Dùng vị trí hiện tại cho điểm đón',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('input[aria-label="Điểm đón"]')?.value==='Vị trí hiện tại');
   await choose(page,'Điểm đến','Điểm đến thử');
   await page.getByRole('button',{name:'Đặt xe ngay',exact:true}).click();
   await page.waitForURL('**/booking');
   await page.getByText('35.500 đ',{exact:true}).first().waitFor();
   assert.equal(await page.getByRole('radio',{name:/^Xe máy,/}).getAttribute('aria-checked'),'true');
   assert.equal(await page.getByTestId('booking-total').innerText(),'35.500 đ');
   if(scenario==='slow-success'){
    assert.equal(await page.getByRole('radio',{name:/^Ô tô 4 chỗ,.*Đang tính/}).count(),1);
    assert.equal(reverseCalls.length,0);
   }
   await page.getByRole('radio',{name:/^Ô tô 4 chỗ,.*58\.800 đ/}).waitFor();
   await page.getByRole('radio',{name:/^Ô tô 7 chỗ,.*67\.200 đ/}).waitFor();
   if(scenario==='slow-success'){
    await page.getByText('Địa chỉ tham chiếu thử nghiệm',{exact:true}).waitFor();
    await page.getByText('Địa chỉ tham chiếu cho vị trí GPS đã chọn',{exact:true}).waitFor();
   }else{
    await page.getByText(/Chưa xác minh tên đường GPS · 10\.84077, 106\.81004/).waitFor();
   }
   assert.equal(reverseCalls.length,1);
   const params=new URL(await page.locator('#ymo-booking-map iframe').getAttribute('src')).searchParams;
   assert.equal(params.get('origin'),'10.84077,106.81004','Reverse-geocoded label must never move GPS');
   assert.deepEqual(quotes.map(q=>q.travelMode).sort(),['DRIVE','TWO_WHEELER']);
   for(const quote of quotes){assert.deepEqual(quote.origin,gps);assert.deepEqual(quote.destination,destination);}
   await page.getByRole('radio',{name:/^Ô tô 4 chỗ,/}).click();
   assert.equal(await page.getByTestId('booking-total').innerText(),'58.800 đ');
   assert.equal(await page.getByTestId('route-distance').innerText(),'4,2 km');
   await page.getByRole('radio',{name:/^Ô tô 7 chỗ,/}).click();
   assert.equal(await page.getByTestId('booking-total').innerText(),'67.200 đ');
   await page.getByRole('radio',{name:/^Xe máy,/}).click();
   assert.equal(await page.getByTestId('booking-total').innerText(),'35.500 đ');
   assert.equal(quotes.length,2);assert.equal(reverseCalls.length,1);
   assert.equal(await page.locator('#ymo-selected-stops').count(),0);
   assert.deepEqual(errors,[]);
   results.push({scenario,status:'PASS',quoteRequests:2,reverseRequests:1});
   await context.close();
  }
  console.log(JSON.stringify(results));
 }finally{await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1});
