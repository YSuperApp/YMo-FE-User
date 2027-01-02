// All API responses are synthetic, including trip, driver and receipt. No provider or real trip writes.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.YMO_BROWSER_ORIGIN||'http://127.0.0.1:8082';
const api='https://ymo-be-devt.onrender.com',bearer='fixture.header.signature',identity={issuer:'fixture',subject:'dev:rating'};
const id='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const driver={name:'Tài xế kiểm thử',rating:5,vehicleBrand:'Xe kiểm thử',vehicleColor:'Xanh',licensePlate:'FIXTURE'};
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,authorization','content-type':'application/json'};
const start='2026-12-26T01:00:00Z',complete='2026-12-26T01:10:00Z',reviewed='2026-12-26T01:11:00Z';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.YMO_BROWSER_EXECUTABLE,headless:true,args:['--no-sandbox']});
 try{
  for(const scenario of ['normal','lost-response','unpaid']){
   const page=await browser.newPage({viewport:{width:390,height:844}});page.setDefaultTimeout(30000);
   let status='in-progress',rating=null,posts=0,details=0;
   const trip=()=>({id,tripCode:'YMO-RATING',status,version:status==='completed'?5:4,serviceId:'motorbike',pickupLabel:'Fixture A',destinationLabel:'Fixture B',distanceMeters:1500,durationSeconds:300,amount:12000,currency:'VND',paymentMethod:'cash',paymentStatus:status==='completed'&&scenario!=='unpaid'?'paid':'pending',createdAt:start,updatedAt:status==='completed'?complete:start,driver:status==='completed'?null:driver,tracking:null,receipt:status==='completed'?{completedAt:complete,paidAt:scenario==='unpaid'?null:complete,driver,canRate:scenario!=='unpaid'&&!rating,rating}:null});
   await page.route('https://maps.googleapis.com/**',r=>r.abort());
   await page.route('https://www.google.com/maps/embed**',r=>r.fulfill({contentType:'text/html',body:'<p>Fixture</p>'}));
   await page.route(api+'/**',async r=>{
    const req=r.request(),method=req.method(),path=new URL(req.url()).pathname;
    const respond=(code,body)=>r.fulfill({status:code,headers,body:JSON.stringify(body)});
    if(method==='OPTIONS')return r.fulfill({status:204,headers});
    if(path.endsWith('/dev-session')&&method==='POST')return respond(200,{accessToken:bearer,tokenType:'Bearer',expiresAt:new Date(Date.now()+600000).toISOString(),identity});
    if(path.endsWith('/identity'))return respond(req.headers().authorization==='Bearer '+bearer?200:401,identity);
    if(path.includes('/trips'))assert.equal(req.headers().authorization,'Bearer '+bearer);
    if(path.endsWith('/trips/active'))return respond(200,{trip:status==='completed'?null:trip()});
    if(path.endsWith('/trips/latest-completed'))return respond(200,{trip:status==='completed'?trip():null});
    if(path.endsWith('/trips/'+id+'/rating')&&method==='POST'){
      assert.equal(scenario==='unpaid',false);posts++;assert.deepEqual(req.postDataJSON(),{stars:4,comment:'Fixture comment'});
      rating={stars:4,comment:'Fixture comment',createdAt:reviewed};
      if(scenario==='lost-response')return r.abort('failed');
      return respond(200,rating);
    }
    if(path.endsWith('/trips/'+id)){details++;return respond(200,trip());}
    return respond(404,{});
   });
   async function login(){
    await page.goto(origin+'/account',{waitUntil:'networkidle'});await page.waitForTimeout(750);
    await page.getByRole('button',{name:'Dùng tài khoản thử nghiệm'}).click();
    await page.getByLabel('Tài khoản thử nghiệm',{exact:true}).fill('fixture');await page.getByLabel('Mật khẩu thử nghiệm',{exact:true}).fill('synthetic-test');
    await page.getByRole('button',{name:'Kết nối phiên thử nghiệm',exact:true}).click();
    await page.getByText('Phiên thử nghiệm đang hoạt động',{exact:true}).waitFor();
    // Use the real in-app link so the memory-only session token is not lost on reload.
    await page.getByRole('link',{name:'Kiểm tra chuyến đang chờ',exact:true}).click();
   }
   try{
    await login();
    await page.getByText('Đang di chuyển',{exact:true}).waitFor();
    assert.equal(await page.getByText('Đánh giá tài xế',{exact:true}).count(),0);
    status='completed';
    await page.getByText('Chuyến đi hoàn tất',{exact:true}).waitFor({timeout:20000});
    if(scenario==='unpaid'){
      await page.getByText('Tiền mặt · Chưa xác nhận thu tiền',{exact:true}).waitFor();
      assert.equal(await page.getByRole('button',{name:'Gửi đánh giá'}).count(),0);assert.equal(posts,0);
    }else{
      await page.getByText('Tiền mặt · Đã thanh toán',{exact:true}).waitFor();
      const submit=page.getByRole('button',{name:'Gửi đánh giá',exact:true});assert(await submit.isDisabled());
      await page.getByRole('radio',{name:'4 sao',exact:true}).click();
      await page.getByLabel('Nhận xét tài xế',{exact:true}).fill('Fixture comment');
      await submit.click();
      await page.getByText('Đã ghi nhận đánh giá',{exact:true}).waitFor();
      assert.equal(posts,1);assert.equal(await page.getByRole('button',{name:'Gửi đánh giá'}).count(),0);
      await page.getByLabel('4 trên 5 sao',{exact:true}).waitFor();
      if(scenario==='lost-response')assert(details>0);
      // Booking no longer displays the most recent completed trip after reauthentication.
      await login();
      await page.getByRole('heading',{name:'Đặt xe',exact:true}).waitFor();
      assert.equal(await page.getByText('Biên nhận chuyến gần nhất',{exact:true}).count(),0);
      assert.equal(await page.getByRole('button',{name:'Gửi đánh giá'}).count(),0);assert.equal(posts,1);
    }
    console.log('Rating Web fixture PASS: '+scenario);
   }catch(e){console.error('Fixture page:',await page.locator('body').innerText().catch(()=>''));throw e;}finally{await page.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
