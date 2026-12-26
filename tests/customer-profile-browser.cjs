// Isolated synthetic profiles. No live credentials, coordinates, or writes.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.YMO_BROWSER_ORIGIN||'http://127.0.0.1:8082',api='https://ymo-be-devt.onrender.com';
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,PUT,OPTIONS','access-control-allow-headers':'content-type,authorization','content-type':'application/json'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.YMO_BROWSER_EXECUTABLE,headless:true,args:['--no-sandbox']});
 try {
  for(const scenario of ['mobile','desktop','unavailable']){
   const page=await browser.newPage({viewport:scenario==='desktop'?{width:1440,height:900}:{width:390,height:844}});
   page.setDefaultTimeout(20000);
   const names=new Map([['alpha',null],['beta','Tên khác']]);let active=null,reads=0,writes=0,permissionCalls=0,logout=0;
   await page.addInitScript(({denied})=>{
     window.fixturePermissionChecks=0;window.fixtureLocationCalls=0;
     Object.defineProperty(navigator.permissions,'query',{configurable:true,value:async()=>{window.fixturePermissionChecks++;return {state:denied?'denied':'granted',onchange:null};}});
     Object.defineProperty(navigator.geolocation,'getCurrentPosition',{configurable:true,value:()=>{window.fixtureLocationCalls++;throw Error('No coordinates allowed');}});
   },{denied:scenario==='desktop'});
   await page.route(api+'/**',async route=>{
    const req=route.request(),path=new URL(req.url()).pathname,method=req.method();
    const respond=(status,body)=>route.fulfill({status,headers,body:JSON.stringify(body)});
    if(method==='OPTIONS')return route.fulfill({status:204,headers});
    if(path.endsWith('/dev-session')&&method==='POST'){
      active=req.postDataJSON().account;assert(names.has(active));
      return respond(200,{identity:{issuer:'fixture',subject:'dev:'+active},accessToken:'fixture.'+active+'.signature',tokenType:'Bearer',expiresAt:new Date(Date.now()+600000).toISOString()});
    }
    if(path.endsWith('/logout')){logout++;active=null;return route.fulfill({status:204,headers});}
    if(path.endsWith('/identity'))return respond(active?200:401,active?{issuer:'fixture',subject:'dev:'+active}:{});
    if(path.endsWith('/profile')){
      assert(active);assert.equal(req.headers().authorization,'Bearer fixture.'+active+'.signature');
      if(method==='GET'){reads++;if(scenario==='unavailable')return respond(503,{});return respond(200,{displayName:names.get(active)});}
      assert.equal(method,'PUT');writes++;const body=req.postDataJSON();assert.deepEqual(Object.keys(body),['displayName']);
      if(writes===1&&scenario==='desktop')return respond(500,{});
      names.set(active,body.displayName);return respond(200,{displayName:body.displayName});
    }
    return respond(404,{});
   });
   const login=async alias=>{
     await page.getByRole('button',{name:'Dùng tài khoản thử nghiệm',exact:true}).click();
     await page.getByLabel('Tài khoản thử nghiệm',{exact:true}).fill(alias);
     await page.getByLabel('Mật khẩu thử nghiệm',{exact:true}).fill('fixture-only');
     await page.getByRole('button',{name:'Kết nối phiên thử nghiệm',exact:true}).click();
     await page.getByRole('heading',{name:'Phiên thử nghiệm đang hoạt động',exact:true}).waitFor();
   };
   const field=page.getByLabel('Tên hiển thị',{exact:true});
   try{
    await page.goto(origin+'/account',{waitUntil:'networkidle'});
    await page.getByRole('heading',{name:'Bạn đang ở chế độ khách',exact:true}).waitFor();
    assert.equal(reads,0);assert.equal(await field.count(),0);
    const queryCount=await page.evaluate(()=>window.fixturePermissionChecks);
    await page.getByRole('button',{name:'Kiểm tra quyền vị trí',exact:true}).click();
    await page.getByText(scenario==='desktop'?'Chưa được cấp quyền':'Đã cấp quyền',{exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>window.fixtureLocationCalls),0);
    assert.equal(await page.evaluate(()=>window.fixturePermissionChecks),queryCount+1);
    await login('alpha');
    if(scenario==='unavailable'){
      await page.getByText('Hồ sơ chưa được bật trên môi trường này.',{exact:true}).waitFor();
      assert.equal(await field.count(),0);assert.equal(writes,0);
    }else{
      await field.waitFor();assert.equal(await field.inputValue(),'');
      assert.equal(await page.getByRole('button',{name:'Lưu thay đổi',exact:true}).isDisabled(),true);
      await field.fill('Tên thử nghiệm');
      await page.getByRole('button',{name:'Lưu thay đổi',exact:true}).click();
      if(scenario==='desktop'){
       await page.getByText('Chưa xác nhận được thay đổi. Tải lại hồ sơ để kiểm tra trước khi lưu lại.',{exact:true}).waitFor();
       await page.getByRole('button',{name:'Lưu thay đổi',exact:true}).click();
      }
      await page.getByText('Đã lưu tên hiển thị.',{exact:true}).waitFor();
      assert.equal(names.get('alpha'),'Tên thử nghiệm');
      await page.getByRole('button',{name:'Tải lại hồ sơ',exact:true}).click();
      await field.waitFor();assert.equal(await field.inputValue(),'Tên thử nghiệm');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      await page.getByRole('button',{name:'Xóa tên hiển thị',exact:true}).click();
      await page.getByText('Đã xóa tên hiển thị.',{exact:true}).waitFor();
      assert.equal(names.get('alpha'),null);
      await field.fill('Tên riêng alpha');await page.getByRole('button',{name:'Lưu thay đổi',exact:true}).click();
      await page.getByText('Đã lưu tên hiển thị.',{exact:true}).waitFor();
    }
    await page.getByRole('button',{name:'Kết thúc phiên thử nghiệm',exact:true}).click();
    await page.getByRole('heading',{name:'Bạn đang ở chế độ khách',exact:true}).waitFor();
    assert.equal(await field.count(),0);assert.equal(logout,1);
    if(scenario!=='unavailable'){
      await login('beta');await field.waitFor();assert.equal(await field.inputValue(),'Tên khác');
      assert.equal(await page.getByText('Tên riêng alpha',{exact:true}).count(),0);
      assert(!await page.evaluate(()=>JSON.stringify(localStorage).includes('Tên riêng alpha')||JSON.stringify(sessionStorage).includes('Tên riêng alpha')));
    }
    console.log('Profile fixture PASS: '+scenario);
   }catch(error){console.error((await page.locator('body').innerText().catch(()=>'' )).slice(0,2400));throw error;}
   finally{await page.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
