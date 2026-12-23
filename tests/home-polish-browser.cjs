const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.YMO_PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.YMO_BROWSER_ORIGIN || 'http://localhost:8084';
const output = path.resolve(process.env.YMO_SCREENSHOT_DIR || '.expo/ui-final-polish/interactions');
(async () => {
 fs.mkdirSync(output,{recursive:true});
 const browser=await chromium.launch({channel:'chrome',headless:true});const report=[];
 try {
  for(const [width,height] of [[320,740],[360,800],[390,420],[844,390],[1024,600],[1440,900]]) {
   const page=await browser.newPage({viewport:{width,height},hasTouch:width<768});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin,{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);
   const options=page.locator('#ymo-vehicle-tabs [role=radio]');
   for(let i=0;i<3;i++) {
    await options.nth(i).click();await page.waitForTimeout(180);
    assert.equal(await options.nth(i).getAttribute('aria-checked'),'true');
    assert.equal(await page.locator('#ymo-vehicle-tabs [aria-checked=true]').count(),1);
    await options.nth(i).screenshot({path:path.join(output,width+'-choice-'+i+'.png')});
   }
   await options.nth(0).focus();await page.keyboard.press('ArrowRight');
   assert.equal(await options.nth(1).getAttribute('aria-checked'),'true');
   const choice=options.nth(1);await choice.scrollIntoViewIfNeeded();const box=await choice.boundingBox();
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
   await page.waitForTimeout(180);assert.ok(Number(await choice.evaluate(e=>getComputedStyle(e).opacity))<1,'pressed feedback');
   await page.screenshot({path:path.join(output,width+'-pressed.png')});await page.mouse.up();
   const cta=page.locator('#ymo-home-submit');await cta.scrollIntoViewIfNeeded();
   const visible=await cta.evaluate(e=>{const r=e.getBoundingClientRect(),n=document.getElementById('ymo-navigation').getBoundingClientRect();return r.top>=0&&r.bottom<=(innerWidth<1024?n.top:innerHeight)+1});
   assert.equal(visible,true,width+': CTA can scroll above navigation');
   await cta.click();assert.ok(await page.getByRole('combobox').first().evaluate(e=>e===document.activeElement),'validation focuses address');
   await page.getByRole('combobox').first().fill('123 Nguyen Van Troi');
   await page.getByRole('combobox').nth(1).fill('456 Dong Khoi');
   await page.locator('#ymo-home-journey > [role=button]').click();
   assert.equal(await page.getByRole('combobox').first().inputValue(),'456 Dong Khoi');
   const dots=page.locator('#ymo-promotions [role=radio]');
   for(let i=0;i<3;i++) {await dots.nth(i).click();assert.equal(await dots.nth(i).getAttribute('aria-checked'),'true');}
   await page.emulateMedia({reducedMotion:'reduce'});
   assert.equal(await options.first().evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
   await cta.click();await page.waitForURL('**/booking');
   assert.deepEqual(errors,[]);report.push({width,height,status:'passed'});await page.close();
  }
  fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(report,null,2));console.log('Passed '+report.length+' interaction scenarios');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
