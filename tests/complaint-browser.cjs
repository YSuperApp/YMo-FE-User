// Synthetic API fixtures only; multipart requests are inspected, never forwarded to a real backend.
const {chromium}=require(process.env.YMO_PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const origin=process.env.YMO_BROWSER_ORIGIN||'http://localhost:8090';
const support=process.env.YMO_REQUEST_MODE==='support';
const copy=support?{entry:'Hỗ trợ chuyến đi',surface:'ymo-trip-support',send:'Gửi yêu cầu hỗ trợ',required:'Vui lòng chọn chủ đề cần hỗ trợ.',content:'Nội dung cần hỗ trợ',subject:'Chủ đề hỗ trợ',menu:'Danh sách chủ đề hỗ trợ',option:'Liên hệ tài xế',close:'Đóng hỗ trợ',notice:'Đã gửi yêu cầu hỗ trợ thành công.'}:{entry:'Khiếu nại',surface:'ymo-complaint',send:'Gửi khiếu nại',required:'Vui lòng chọn chủ đề khiếu nại.',content:'Nội dung khiếu nại',subject:'Chủ đề khiếu nại',menu:'Danh sách chủ đề khiếu nại',option:'Tài xế (thái độ, hành vi)',close:'Đóng khiếu nại',notice:'Đã gửi khiếu nại thành công.'};
const id='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const identity={issuer:'fixture',subject:'dev:complaint-ui'};
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,authorization','content-type':'application/json'};
const trip={id,tripCode:'YMO-18',status:'completed',version:5,serviceId:'motorbike',pickupLabel:'Chợ Bến Thành',destinationLabel:'Sân bay Tân Sơn Nhất',amount:47639,currency:'VND',paymentStatus:'paid',paymentMethod:'cash',createdAt:'2026-12-27T01:42:00Z',updatedAt:'2026-12-27T02:02:00Z',distanceMeters:8200,durationSeconds:1200,driver:null,tracking:null,receipt:{completedAt:'2026-12-27T02:02:00Z',paidAt:'2026-12-27T02:02:00Z',driver:null,canRate:false,rating:null}};
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aG38AAAAASUVORK5CYII=','base64');
(async()=>{
 fs.mkdirSync('.expo/complaint',{recursive:true});
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  for(const [width,scenario] of [[320,'success'],[390,'success'],[768,'success'],[1440,'success'],[390,'validation'],[390,'uncertain'],[1440,'recovery'],[390,'slow']]){
   const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage(),errors=[],requestIds=[],receipts=new Map();let writes=0,releaseReply;
   const delayedReply=new Promise(resolve=>{releaseReply=resolve;});
   page.setDefaultTimeout(15000);page.on('pageerror',error=>errors.push(error.message));
   await page.clock.setFixedTime(new Date('2026-12-28T03:00:00Z'));
   await context.route('**/api/**',async route=>{
    const req=route.request(),path=new URL(req.url()).pathname;
    const reply=(status,data)=>route.fulfill({status,headers,body:JSON.stringify(data)});
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
    if(path.endsWith('/dev-session'))return reply(200,{accessToken:'fixture.header.signature',tokenType:'Bearer',expiresAt:'2026-12-28T03:10:00Z',identity});
    if(path.endsWith('/identity'))return reply(200,identity);
    if(path.endsWith('/service-requests')&&req.method()==='POST'){
     writes++;assert.equal(req.headers().authorization,'Bearer fixture.header.signature');
     const body=await new Request(req.url(),{method:'POST',headers:req.headers(),body:req.postDataBuffer()}).formData();
     const requestId=body.get('requestId');requestIds.push(requestId);assert.equal(body.get('requestType'),support?'support':'complaint');assert.equal(body.get('tripId'),id);assert.equal(body.get('topic'),support?'driver-contact':'driver');assert.equal(body.get('customerSubject'),null);assert.equal(body.get('senderType'),null);
     const files=body.getAll('files');assert.equal(files.length,1);assert.equal(body.get('attachmentCount'),'1');assert.equal(files[0].name,'minh-chung.png');assert.equal(files[0].type,'image/png');assert.deepEqual(Buffer.from(await files[0].arrayBuffer()),png);
     const receipt={id:requestId,requestType:support?'support':'complaint',topic:body.get('topic'),tripId:id,status:'pending',attachmentCount:1,createdAt:'2026-12-28T03:00:00Z'};
     if(scenario==='validation'&&writes===1)return reply(400,{code:'SERVICE_REQUEST_INVALID'});
     if(scenario==='uncertain'&&writes===1)return route.abort('failed');
     receipts.set(requestId,receipt);if(scenario==='recovery'&&writes===1)return route.abort('failed');if(scenario==='slow')await delayedReply;return reply(200,receipt);
    }
    if(path.includes('/service-requests/')){const receipt=receipts.get(path.split('/').at(-1));return receipt?reply(200,receipt):reply(404,{});}
    if(req.method()==='POST')throw Error('Unexpected real operation: '+path);
    if(path.endsWith('/trips/history'))return reply(200,{items:[trip],nextCursor:null});
    if(path.endsWith('/trips/history/'+id))return reply(200,{trip,rebook:{pickup:{latitude:10.77,longitude:106.7},destination:{latitude:10.81,longitude:106.72}}});
    if(path.endsWith('/trips/active'))return reply(200,{trip:null});
    if(path.endsWith('/support'))return reply(200,[]);
    return reply(404,{});
   });
   await page.goto(origin+'/history',{waitUntil:'networkidle',timeout:60000});
   await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
   await page.getByRole('button',{name:'Dùng tài khoản thử nghiệm',exact:true}).click();
   await page.getByRole('textbox',{name:'Tài khoản thử nghiệm',exact:true}).fill('fixture-user');
   await page.getByLabel('Mật khẩu thử nghiệm',{exact:true}).fill('fixture-secret');
   await page.getByRole('button',{name:'Kết nối phiên thử nghiệm',exact:true}).click();
   await page.getByRole('button',{name:'Kết thúc phiên thử nghiệm',exact:true}).waitFor();
   await page.locator('a[href="/history"]').first().click();
   await page.getByTestId('history-trip-'+id).click();
   await page.getByRole('button',{name:copy.entry,exact:true}).click();
   const surface=page.locator('#'+copy.surface+(width<768?'-page':'-dialog'));await surface.waitFor();
   assert.equal(await page.locator('#'+copy.surface+(width<768?'-dialog':'-page')).count(),0);
   await page.getByRole('button',{name:copy.send,exact:true}).click();
   await page.getByText(copy.required,{exact:true}).waitFor();
   const contentBefore=await page.getByRole('textbox',{name:copy.content,exact:true}).boundingBox();
   const surfaceBefore=await surface.boundingBox();
   await page.getByRole('button',{name:copy.subject,exact:true}).click();
   await page.getByRole('radiogroup',{name:copy.menu,exact:true}).waitFor();
   const contentAfter=await page.getByRole('textbox',{name:copy.content,exact:true}).boundingBox();
   const surfaceAfter=await surface.boundingBox();
   assert(Math.abs(contentBefore.y-contentAfter.y)<=1,'dropdown must not move the content field');
   assert(Math.abs(surfaceBefore.height-surfaceAfter.height)<=1,'dropdown must not resize the popup/page');
   assert.equal(await page.getByRole('radio').count(),8);
   await page.getByRole('radio',{name:copy.option,exact:true}).click();
   await page.getByRole('textbox',{name:copy.content,exact:true}).fill(support?'Tôi cần hỗ trợ liên hệ tài xế để tìm đồ để quên.':'Tài xế chưa đón khách tại đúng vị trí đã hẹn.');
   const chooserPromise=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Thêm ảnh hoặc video',exact:true}).click();
   await (await chooserPromise).setFiles({name:'minh-chung.png',mimeType:'image/png',buffer:png});
   await page.getByRole('button',{name:'Xóa tệp minh-chung.png',exact:true}).waitFor();
   await page.getByRole('button',{name:copy.subject,exact:true}).click();await page.getByRole('radiogroup',{name:copy.menu,exact:true}).waitFor();
   if(scenario==='success')await page.screenshot({path:'.expo/complaint/'+width+(support?'-support':'')+'-topics.png',fullPage:true});
   await page.getByRole('button',{name:copy.subject,exact:true}).click();
   await page.getByRole('button',{name:copy.send,exact:true}).click();
   if(scenario==='slow'){
    await page.getByText('Đang gửi…',{exact:true}).waitFor();assert(await page.getByRole('button',{name:copy.send,exact:true}).isDisabled());assert(await page.getByRole('button',{name:width<768?'Quay lại chi tiết chuyến đi':copy.close,exact:true}).isDisabled());assert(!(await page.getByRole('textbox',{name:copy.content,exact:true}).isEditable()));releaseReply();
   }
   if(scenario==='validation'){
    await page.getByText('Chưa gửi được yêu cầu. Vui lòng kiểm tra nội dung và tệp đính kèm.',{exact:true}).waitFor();assert(await page.getByRole('textbox',{name:copy.content,exact:true}).isEditable());await page.getByRole('button',{name:'Xóa tệp minh-chung.png',exact:true}).waitFor();await page.getByRole('button',{name:copy.send,exact:true}).click();
   }
   if(scenario==='uncertain'){
    await page.getByText('Chưa xác nhận được kết quả gửi. Bấm “Gửi lại yêu cầu” để kiểm tra lại mà không tạo yêu cầu trùng.',{exact:true}).waitFor();assert(!(await page.getByRole('textbox',{name:copy.content,exact:true}).isEditable()));assert(await page.getByRole('button',{name:copy.subject,exact:true}).isDisabled());await page.getByRole('button',{name:copy.send,exact:true}).click();
   }
   await page.getByText(copy.notice,{exact:true}).waitFor();
   assert.equal(writes,['validation','uncertain'].includes(scenario)?2:1);if(scenario==='uncertain')assert.equal(new Set(requestIds).size,1);assert(await page.getByRole('button',{name:copy.send,exact:true}).isDisabled());assert(!(await page.getByRole('textbox',{name:copy.content,exact:true}).isEditable()));
   assert(!(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)));
   const box=await surface.boundingBox();assert(box.x>=0&&box.x+box.width<=width+1);
   await page.screenshot({path:'.expo/complaint/'+width+(support?'-support':'')+'-'+scenario+'-sent.png',fullPage:true});
   await page.getByRole('button',{name:width<768?'Quay lại chi tiết chuyến đi':copy.close,exact:true}).click();
   await page.locator('#ymo-history-detail-identity').waitFor();
   assert.deepEqual(errors,[]);console.log(width+': '+(support?'support':'complaint')+' '+scenario+' passed');await context.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
