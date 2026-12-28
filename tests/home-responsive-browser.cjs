// Run against the exported local preview, without production credentials.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.YMO_PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.YMO_BROWSER_ORIGIN || 'http://127.0.0.1:8082';
const output = path.resolve(process.env.YMO_SCREENSHOT_DIR || '.expo/ui-final-polish/responsive');
const sizes = [[320,740],[360,800],[375,812],[390,844],[412,915],[430,932],[480,854],[600,960],[768,1024],[820,1180],
  [1024,768],[1280,800],[1366,768],[1440,900],[1600,900],[1920,1080],[2560,1440],[844,390],[1024,600],[390,420]];

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ ...(process.env.YMO_CHROME_PATH ? { executablePath: process.env.YMO_CHROME_PATH } : { channel: 'chrome' }), headless: true });
  const report = [];
  try {
    for (const [width,height] of sizes) {
      const touch = width < 768 || height < 450;
      const page = await browser.newPage({ viewport: {width,height}, isMobile: touch, hasTouch: touch });
      const errors = [], failures = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('requestfailed', r => failures.push(r.url()));
      page.on('response', r => { if(r.status() >= 400) failures.push(r.status() + ' ' + r.url()); });
      await page.route('**/api/customer/places/**', route=>route.fulfill({status:route.request().method()==='OPTIONS'?204:200,headers:require('./fixtures/quotes.cjs').headers,body:route.request().method()==='OPTIONS'?'':'{"suggestions":[]}'}));
      await page.goto(origin, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => [...document.images].filter(i => i.getBoundingClientRect().width > 0).every(i => i.complete && i.naturalWidth > 0));
      // expo-image fades decoded images into view; let the first painted frame settle.
      await page.waitForTimeout(250);
      const geometry = await page.evaluate(() => {
        const rect = selector => document.querySelector(selector).getBoundingClientRect().toJSON();
        const nav = [...document.querySelectorAll('#ymo-navigation-inner > a')].filter(a => a.getClientRects().length);
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          hero: rect('#ymo-home-hero'), booking: rect('#ymo-home-booking'),
          header: rect('#ymo-navigation-inner'), links: nav.map(a=>a.getBoundingClientRect().toJSON()),
          benefits: getComputedStyle(document.querySelector('#ymo-home-benefits')).display,
          heroBenefits: getComputedStyle(document.querySelector('#ymo-hero-benefits')).display,
          heroBenefitRects: [...document.querySelectorAll('#ymo-hero-benefits > div')].map(a=>a.getBoundingClientRect().toJSON()),
          pills: [...document.querySelectorAll('#ymo-vehicle-tabs [role=radio]')].map(a=>({
            ...a.getBoundingClientRect().toJSON(), overflow: a.scrollWidth > a.clientWidth + 1,
          })),
          promotion: rect('#ymo-promotions'),
          mobileHeader: rect('#ymo-mobile-header'),
          controls: [...document.querySelectorAll('#ymo-vehicle-tabs [role=radio]')].map(e => {
            const p=e.getBoundingClientRect(),c=e.querySelector('[data-testid=vehicle-choice-content]'),b=c.getBoundingClientRect();
            return {centerX:b.x+b.width/2-p.x-p.width/2,centerY:b.y+b.height/2-p.y-p.height/2,direction:getComputedStyle(c).flexDirection,
              childrenFit:[...c.children].every(el=>el.getBoundingClientRect().left>=p.left-1&&el.getBoundingClientRect().right<=p.right+1)};
          }),
          fonts: [...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family),
        };
      });
      assert.equal(geometry.overflow, false, width + ': page fits');
      assert.notEqual(geometry.benefits, 'none', width + ': all benefit cards available');
      assert.notEqual(geometry.heroBenefits, 'none', width + ': hero benefits available');
      if(width >= 1024) {
        assert.ok(geometry.booking.right <= geometry.hero.left, width + ': booking and hero sit side by side without overlap');
        assert.ok(Math.abs(geometry.booking.top - geometry.hero.top) <= 2, width + ': hero and booking share a top edge');
      } else {
        assert.ok(geometry.booking.top >= geometry.hero.bottom, width + ': booking follows hero without overlap');
      }
      assert.ok(geometry.heroBenefitRects.every(a=>a.bottom <= geometry.hero.bottom), width + ': hero benefits stay within hero');
      assert.ok(geometry.pills.every(p=>!p.overflow && p.height>=44), width + ': readable touch targets');
      assert.ok(geometry.fonts.some(f=>f.includes('Be Vietnam Pro')), width + ': font actually loaded');
      assert.ok(geometry.controls.every(c=>Math.abs(c.centerX)<=2&&Math.abs(c.centerY)<=2&&c.childrenFit),width+': icon/label truly centered and contained');
      assert.equal(new Set(geometry.controls.map(c=>c.direction)).size,1,width+': all three selectors use the same direction');
      assert.ok(geometry.promotion.top >= Math.max(geometry.booking.bottom,geometry.hero.bottom)+20,width+': promotions follow the booking workspace');
      if(width<1024) assert.equal(geometry.mobileHeader.height,72,width+': mobile header height');
      if(width>=1024) {
        assert.ok(geometry.booking.width >= geometry.hero.width && geometry.booking.width >= 450, width + ': booking gets the larger column');
        assert.ok(Math.abs(geometry.booking.height - geometry.hero.height)<=2, width + ': two columns align');
        assert.ok(geometry.links.every(a=>Math.abs(a.width-geometry.links[0].width)<1), width + ': equal nav spacing');
        assert.ok(Math.abs(geometry.header.left-(width-geometry.header.width)/2)<1, width + ': centered header');
      }
      await page.screenshot({ path:path.join(output,`${width}x${height}-top.png`) });
      await page.locator('#ymo-home-benefits').scrollIntoViewIfNeeded();
      await page.screenshot({ path:path.join(output,`${width}x${height}-benefits.png`) });
      const input = page.getByRole('combobox').first();
      await input.fill('123 Nguyen Van Troi, Bien Hoa');
      await input.scrollIntoViewIfNeeded();
      const field = await input.evaluate(el=>{
        const parent=el.closest('[data-testid=text-field]'),label=parent.querySelector('[dir=auto]');
        return {input:el.getBoundingClientRect().toJSON(),field:parent.getBoundingClientRect().toJSON(),
          label:label.getBoundingClientRect().toJSON(),outline:getComputedStyle(el).outlineStyle};
      });
      assert.equal(field.outline,'none',width+': no inner focus rectangle');
      assert.ok(field.label.bottom<=field.input.top+1,width+': label clear of entered text');
      assert.ok(field.input.bottom<=field.field.bottom-3,width+': input fits frame');
      assert.deepEqual(errors,[],width+': console clean');
      assert.deepEqual(failures,[],width+': network assets load');
      report.push({width,height,automated:'passed',visual:'requires-review',geometry});
      await page.close();
    }
    // Effective CSS widths corresponding to 125% and 150% desktop zoom.
    // This covers reflow; it does not claim physical browser chrome/OS zoom coverage.
    for(const scale of [1.25,1.5]) {
      const page=await browser.newPage({viewport:{width:Math.round(1440/scale),height:Math.round(900/scale)},deviceScaleFactor:scale});
      await page.goto(origin,{waitUntil:'networkidle'});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      await page.screenshot({path:path.join(output,`zoom-equivalent-${scale}.png`)});
      report.push({zoomEquivalent:scale,status:'passed'}); await page.close();
    }
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.goto(origin,{waitUntil:'networkidle'});
    await page.evaluate(() => {
      const text = [...document.querySelectorAll('#ymo-home h1, #ymo-home h2, #ymo-home input, #ymo-home [dir=auto]')];
      const sizes = text.map(el=>({el, font:getComputedStyle(el).fontSize,line:getComputedStyle(el).lineHeight,
        icon:getComputedStyle(el).fontFamily.includes('MaterialDesignIcons')}));
      for(const {el,font,line,icon} of sizes) if(!icon) {
        el.style.setProperty('font-size',parseFloat(font)*1.2+'px','important');
        if(line!=='normal') el.style.setProperty('line-height',parseFloat(line)*1.2+'px','important');
      }
    });
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'increased text reflow');
    assert.equal(await page.locator('#ymo-vehicle-tabs [role=radio]').evaluateAll(items=>items.every(el=>el.scrollWidth<=el.clientWidth+1)),true,'larger text stays inside vehicle choices');
    await page.locator('#ymo-home-benefits').scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(output,'increased-text.png')});
    report.push({textScale:1.2,status:'passed'});
    for(const width of [320,600,820,1024,1920]) {
      await page.setViewportSize({width,height:900});
      for(const route of ['/booking','/schedule','/wallet','/history','/account','/explore']) {
        await page.goto(origin+route,{waitUntil:'networkidle'});
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${route} ${width}: no overflow`);
      }
    }
    report.push({existingRoutes:'6 routes at 5 widths',status:'passed'});
    fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(report,null,2));
    console.log('Passed: '+report.length+' scenarios; screenshots: '+output);
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
