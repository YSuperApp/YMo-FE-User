// Destination-first home geometry, with no live provider requests.
const {chromium}=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const origin=process.env.YMO_BROWSER_ORIGIN||'http://localhost:8081';
const output=path.resolve('.expo/home-destination-responsive');
(async()=>{
 fs.mkdirSync(output,{recursive:true});const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  for(const [width,height] of [[320,600],[360,800],[390,844],[600,960],[768,1024],[820,1180],[1024,600],[1366,768],[1440,900],[1920,1080]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/api/customer/**',r=>r.fulfill({contentType:'application/json',body:'{"suggestions":[]}'}));
   await page.goto(origin,{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);
   assert.equal(await page.getByRole('combobox').count(),1);assert.equal(await page.getByRole('radio').count(),0);
   const geometry=await page.evaluate(()=>{
    const box=id=>document.getElementById(id).getBoundingClientRect().toJSON();
    return {overflow:document.documentElement.scrollWidth>innerWidth,hero:box('ymo-home-hero'),card:box('ymo-destination-card'),
     benefits:[...document.querySelectorAll('#ymo-benefit-grid > div')].map(e=>e.getBoundingClientRect().toJSON()),
     headline:box('ymo-home-heading'),claims:box('ymo-hero-benefits')};
   });
   assert(!geometry.overflow,width+': no page overflow');assert(geometry.card.top<geometry.hero.bottom);
   assert(geometry.claims.bottom<=geometry.card.top,width+': hero copy clears form');assert.equal(geometry.benefits.length,4);
   const cta=page.getByRole('button',{name:'Đặt xe ngay',exact:true});await cta.scrollIntoViewIfNeeded();
   const bounds=await cta.boundingBox();assert(bounds.width>=44&&bounds.height>=44);
   await cta.click();await page.getByText('Vui lòng nhập điểm đến của bạn.',{exact:true}).waitFor();
   assert(await page.getByRole('combobox').evaluate(e=>e===document.activeElement));
   await page.getByRole('button',{name:'Nhận ưu đãi ngay',exact:true}).click();
   await page.getByText(/Ưu đãi chưa được áp dụng vào giá chuyến đi hiện tại/).waitFor();
   await page.keyboard.press('Escape');
   await page.screenshot({path:path.join(output,width+'x'+height+'.png'),fullPage:true});
   assert.deepEqual(errors,[]);await page.close();
  }
  console.log('Passed 10 responsive home scenarios.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
