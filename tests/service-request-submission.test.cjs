const {test}=require('node:test'),assert=require('node:assert/strict');
const {ApiError}=require('../src/services/api/errors.ts');
const {createRequestSubmission}=require('../src/features/support/service-request-submission.ts');
const id='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const draft={requestType:'complaint',tripId:null,topic:'driver',content:'Nội dung khiếu nại',files:[]};
const receipt={id,requestType:'complaint',topic:'driver',tripId:null,status:'pending',attachmentCount:0,createdAt:'2026-12-31T00:00:00Z'};
test('uncertain network retry freezes payload and reuses the original request ID',async()=>{
 const calls=[];let attempt=0;
 const store=createRequestSubmission({uuid:()=>id,client:{submit:async input=>{calls.push(input);if(++attempt===1)throw new ApiError('network');return receipt;},get:async()=>{throw new ApiError('http',404);}}});
 await store.submit(draft);assert(store.getSnapshot().uncertain);
 await store.submit({...draft,content:'Changed content must not be used'});
 assert.equal(calls[0].requestId,calls[1].requestId);assert.equal(calls[1].content,draft.content);assert.equal(store.getSnapshot().receipt.id,id);store.dispose();
});
test('a lost response is recovered through the owner-scoped receipt',async()=>{
 const store=createRequestSubmission({uuid:()=>id,client:{submit:async()=>{throw new ApiError('network');},get:async()=>receipt}});
 await store.submit(draft);assert.equal(store.getSnapshot().receipt.id,id);assert(!store.getSnapshot().uncertain);store.dispose();
});
test('double clicks make only one request, deterministic errors unlock editing',async()=>{
 let release,calls=0;const store=createRequestSubmission({uuid:()=>id,client:{submit:async()=>{calls++;await new Promise(resolve=>release=resolve);throw new ApiError('http',400);},get:async()=>{throw Error('must not recover a validation error');}}});
 const first=store.submit(draft);await store.submit(draft);assert.equal(calls,1);assert(store.getSnapshot().busy);release();await first;assert(!store.getSnapshot().uncertain);assert(!store.getSnapshot().busy);assert(store.getSnapshot().message);store.dispose();
});
test('request ID initialization failure shows an error and allows a later retry',async()=>{
 let attempts=0,calls=0;const store=createRequestSubmission({uuid:()=>{if(++attempts===1)throw Error('Synthetic unavailable random source');return id;},client:{submit:async()=>{calls++;return receipt;},get:async()=>receipt}});
 await store.submit(draft);assert.equal(calls,0);assert(!store.getSnapshot().busy);assert(store.getSnapshot().message);await store.submit(draft);assert.equal(calls,1);assert.equal(store.getSnapshot().receipt.id,id);store.dispose();
});
