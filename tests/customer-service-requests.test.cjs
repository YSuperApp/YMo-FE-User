const {test}=require('node:test'),assert=require('node:assert/strict');
const {createApiClient}=require('../src/services/api/client.ts');
const {createCustomerServiceRequestClient,appendRequestFile}=require('../src/features/support/customer-service-request-client.ts');
const id='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',tripId='11111111-2222-4333-8444-555555555555';
const input={requestId:id,requestType:'complaint',tripId,topic:'driver',content:'Nội dung khiếu nại',files:[]};
const receipt={id,requestType:'complaint',topic:'driver',tripId,status:'pending',attachmentCount:0,createdAt:'2026-12-31T00:00:00Z'};

test('authenticated multipart preserves FormData and leaves boundary to the transport',async()=>{
 const body=new FormData();body.append('content','Nội dung thử nghiệm');let sent;
 const api=createApiClient({baseUrl:'https://api.example.invalid',getAccessToken:()=> 'fixture',fetch:async(_url,options)=>{sent=options;return new Response(JSON.stringify(receipt));}});
 await api.request('/api/customer/service-requests',{method:'POST',body,decode:value=>value});
 assert.equal(sent.body,body);assert.equal(sent.headers.get('Content-Type'),null);assert.equal(sent.headers.get('Authorization'),'Bearer fixture');assert.equal(sent.credentials,'omit');assert.equal(sent.cache,'no-store');
});
test('customer intake sends only scoped fields, supports both types and validates matching receipts',async()=>{
 let path,options;const client=createCustomerServiceRequestClient(async(p,o)=>{path=p;options=o;return o.decode(receipt);});
 await client.submit({...input,customerIssuer:'untrusted',senderType:'driver'});
 assert.equal(path,'/api/customer/service-requests');assert(options.body instanceof FormData);assert.equal(options.body.get('requestId'),id);assert.equal(options.body.get('tripId'),tripId);assert.equal(options.body.get('requestType'),'complaint');assert.equal(options.body.get('attachmentCount'),'0');assert.equal(options.body.get('customerIssuer'),null);assert.equal(options.body.get('senderType'),null);
 await assert.rejects(createCustomerServiceRequestClient(async(_p,o)=>o.decode({...receipt,id:tripId})).submit(input));
 await assert.rejects(createCustomerServiceRequestClient(async(_p,o)=>o.decode({...receipt,requestType:'support'})).submit(input));
 await assert.rejects(createCustomerServiceRequestClient(async(_p,o)=>o.decode({...receipt,attachmentCount:1})).submit(input));
 const support={...input,requestType:'support',topic:'driver-contact'};
 await createCustomerServiceRequestClient(async(_p,o)=>o.decode({...receipt,requestType:'support',topic:'driver-contact'})).submit(support);
});
test('file adapters append actual web files or native local URI objects',()=>{
 const values=[];const form={append(...args){values.push(args);}};
 appendRequestFile(form,{uri:'file:///cache/photo.png',name:'photo.png',mimeType:'image/png',size:50});
 assert.deepEqual(values[0],['files',{uri:'file:///cache/photo.png',name:'photo.png',type:'image/png'}]);
 assert.throws(()=>appendRequestFile(form,{uri:'https://evil.invalid/photo.png',name:'photo.png',mimeType:'image/png',size:50}));
 const file=new Blob(['png'],{type:'image/png'});appendRequestFile(form,{file,uri:'blob:fixture',name:'photo.png',mimeType:'image/png',size:3});assert.equal(values[1][1],file);
});
test('video multipart carries bytes and requires an attachment acknowledgement',async()=>{
 const file=new Blob([new Uint8Array([0,0,0,24,102,116,121,112,105,115,111,109])],{type:'video/mp4'});
 const videoInput={...input,files:[{uri:'blob:fixture',file,name:'clip.mp4',mimeType:'video/mp4',size:file.size}]};
 await createCustomerServiceRequestClient(async(_p,options)=>{const sent=options.body.getAll('files');assert.equal(sent.length,1);assert.equal(sent[0].name,'clip.mp4');assert.equal(sent[0].type,'video/mp4');assert.equal(sent[0].size,file.size);return options.decode({...receipt,attachmentCount:1});}).submit(videoInput);
});
