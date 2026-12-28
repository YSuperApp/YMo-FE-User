// Run after build:web against the exported SSR preview. No real booking or external API calls.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.YMO_PLAYWRIGHT_MODULE || 'playwright');
const fixtures = require('./fixtures/quotes.cjs');
const origin = process.env.YMO_BROWSER_ORIGIN || 'http://127.0.0.1:8082';
const output = path.resolve(process.env.YMO_SCREENSHOT_DIR || '.expo/web-redesign');
const routes = ['/','/booking','/explore','/schedule','/wallet','/history','/account'];

(async()=>{
  fs.mkdirSync(output,{recursive:true});
  const browser = await chromium.launch({headless:true,...(process.env.YMO_CHROME_PATH ? {executablePath:process.env.YMO_CHROME_PATH} : {channel:'chrome'})});
  try {
    for (const width of [320,390,768,1024,1440,1920]) {
      const page=await browser.newPage({viewport:{width,height:900}});
      const errors=[];
      page.on('pageerror',e=>errors.push(page.url()+': '+e.message));
      await page.route('**/api/customer/**',route=>{
        if(route.request().url().endsWith('/api/customer/quotes/preview')) return fixtures.fulfill(route);
        return route.fulfill({status:route.request().method()==='OPTIONS'?204:200,headers:fixtures.headers,body:route.request().method()==='OPTIONS'?'':'{"suggestions":[]}'});
      });
      await page.route('https://www.google.com/maps/embed**',route=>route.fulfill({contentType:'text/html',body:'<p>Map fixture (not live)</p>'}));
      for (const route of routes) {
        await page.goto(origin+route,{waitUntil:'networkidle'});
        await page.evaluate(()=>document.fonts.ready);
        await page.waitForFunction(()=>[...document.images].filter(i=>i.getBoundingClientRect().width>0).every(i=>i.complete&&i.naturalWidth>0));
        const metrics=await page.evaluate(()=>({
          overflow:document.documentElement.scrollWidth>innerWidth,
          heading:document.querySelector('[aria-level="1"]')?.textContent,
          ...(document.querySelector('#ymo-home-intro')?{
             hero:document.querySelector('#ymo-home-hero').getBoundingClientRect().toJSON(),
             card:document.querySelector('#ymo-home-booking').getBoundingClientRect().toJSON(),
             vehicleFit:[...document.querySelectorAll('#ymo-vehicle-tabs [role=radio]')].every(el=>el.scrollWidth<=el.clientWidth+1)
          }:{})
        }));
        assert.equal(metrics.overflow,false,width+' '+route+' overflow');
        assert.ok(metrics.heading,width+' '+route+' heading');
        if(route==='/'){
          assert.ok(metrics.vehicleFit,'vehicle overflow '+width);
          if(width>=1024) assert.ok(metrics.card.right<=metrics.hero.left+1,'desktop columns');
          else assert.ok(metrics.card.top>=metrics.hero.bottom,'mobile booking follows hero');
        }
        if([390,1440].includes(width)) {
          // Let Expo Image finish its initial fade before the review capture.
          await page.waitForTimeout(250);
          await page.screenshot({path:path.join(output,width+(route==='/'?'-home':route.replace('/','-'))+'.png')});
        }
      }
      if(width===390||width===1440){
        await page.goto(origin,{waitUntil:'networkidle'});
        await page.getByRole('button',{name:'Đặt xe ngay',exact:true}).click();
        await page.getByText('Vui lòng nhập điểm đón.',{exact:true}).waitFor();
        const pickup=page.getByRole('combobox',{name:'Điểm đón',exact:true});
        const destination=page.getByRole('combobox',{name:'Điểm đến',exact:true});
        await pickup.fill('Trường Sĩ quan Lục quân 2');await destination.fill('Ga Biên Hòa');
        await page.getByRole('button',{name:'Đổi điểm đón và điểm đến'}).click();
        assert.equal(await pickup.inputValue(),'Ga Biên Hòa');
        assert.equal(await destination.inputValue(),'Trường Sĩ quan Lục quân 2');
        await page.getByRole('radio',{name:'Ô tô 4 chỗ',exact:true}).click();
        assert.equal(await page.getByRole('radio',{name:'Ô tô 4 chỗ',exact:true}).getAttribute('aria-checked'),'true');
        await page.getByRole('button',{name:'Đặt xe ngay',exact:true}).click();
        await page.waitForURL('**/booking');
        await page.waitForFunction(()=>document.querySelector('[data-testid=booking-total]')?.textContent==='82.000 đ');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
        await page.screenshot({path:path.join(output,width+'-quote-fixture.png')});
        await page.getByRole('button',{name:'Quay lại',exact:true}).click();await page.waitForURL(origin+'/');
      }
      assert.deepEqual(errors,[],width+': browser page errors');
      console.log(width+'px: all 7 routes passed'+([390,1440].includes(width)?'; validation, swap, vehicle and fixture quote passed':''));
      await page.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
