// Browser fixtures only: no live credentials or writes.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.YMO_BROWSER_ORIGIN||'http://127.0.0.1:8082',api='https://ymo-be-devt.onrender.com';
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,authorization','content-type':'application/json'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.YMO_BROWSER_EXECUTABLE,headless:true,args:['--no-sandbox']});
 try{
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});page.setDefaultTimeout(20000);
   let active=null,attempts=[],rows=new Map(),lose=width===1440;
   await page.route(api+'/**',async route=>{
    const req=route.request(),path=new URL(req.url()).pathname,method=req.method();
    const respond=(status,body)=>route.fulfill({status,headers,body:JSON.stringify(body)});
    if(method==='OPTIONS')return route.fulfill({status:204,headers});
    if(path.endsWith('/dev-session')&&method==='POST'){
     active=req.postDataJSON().account;return respond(200,{identity:{issuer:'fixture',subject:'dev:'+active},accessToken:'fixture.'+active+'.signature',tokenType:'Bearer',expiresAt:new Date(Date.now()+600000).toISOString()});
    }
    if(path.endsWith('/logout')){active=null;return route.fulfill({status:204,headers});}
    if(path.endsWith('/identity'))return respond(active?200:401,active?{issuer:'fixture',subject:'dev:'+active}:{});
    if(path.endsWith('/profile'))return respond(200,{displayName:null});
    if(path.endsWith('/support')){
     assert(active);assert.equal(req.headers().authorization,'Bearer fixture.'+active+'.signature');
     if(method==='GET')return respond(200,rows.get(active)??[]);
     const body=req.postDataJSON();attempts.push(body);assert.equal(body.tripId,null);assert.deepEqual(Object.keys(body).sort(),['category','message','requestId','tripId']);
     const saved={requestId:body.requestId,category:body.category,createdAt:new Date().toISOString()};
     const existing=rows.get(active)??[];
     if(!existing.some(x=>x.requestId===saved.requestId))rows.set(active,[saved,...existing]);
     if(lose){lose=false;return route.abort('failed');}
     return respond(200,rows.get(active).find(x=>x.requestId===saved.requestId));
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
   try{
    await page.goto(origin+'/account',{waitUntil:'networkidle'});
    await page.getByText('Trợ giúp & phản hồi',{exact:true}).waitFor();
    assert.equal(await page.getByLabel('Nội dung phản hồi').count(),0);
    await login('alpha');const field=page.getByLabel('Nội dung phản hồi');await field.waitFor();
    await page.getByText('Chưa có phản hồi.',{exact:true}).waitFor();
    assert(await page.getByRole('button',{name:'Gửi phản hồi',exact:true}).isDisabled());
    await page.getByRole('radio',{name:'Lỗi kỹ thuật'}).click();await field.fill('Lỗi thử nghiệm tổng hợp');
    await page.getByRole('button',{name:'Gửi phản hồi',exact:true}).click();
    if(width===1440){await page.getByRole('button',{name:'Gửi lại cùng mã',exact:true}).waitFor();await page.getByRole('button',{name:'Gửi lại cùng mã',exact:true}).click();}
    await page.getByText('Đã lưu phản hồi vào DEV.',{exact:true}).waitFor();
    assert.equal(rows.get('alpha').length,1);
    if(width===1440)assert.equal(attempts[0].requestId,attempts[1].requestId);
    await page.getByRole('button',{name:'Kết thúc phiên thử nghiệm',exact:true}).click();
    await page.getByRole('heading',{name:'Bạn đang ở chế độ khách',exact:true}).waitFor();
    assert.equal(await page.getByLabel('Nội dung phản hồi').count(),0);
    await login('beta');await page.getByText('Chưa có phản hồi.',{exact:true}).waitFor();
    assert.equal(await page.getByText(rows.get('alpha')[0].requestId,{exact:true}).count(),0);
    assert(!await page.evaluate(()=>JSON.stringify(localStorage).includes('Lỗi thử nghiệm tổng hợp')||JSON.stringify(sessionStorage).includes('Lỗi thử nghiệm tổng hợp')));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    console.log('Support fixture PASS width='+width);
   }catch(error){console.error((await page.locator('body').innerText().catch(()=>'' )).slice(0,4000));throw error;}
   finally{await page.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
