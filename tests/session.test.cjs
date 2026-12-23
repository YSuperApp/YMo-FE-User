const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { once } = require('node:events');
const { createSessionStore } = require('../src/features/session/session-store.ts');
const { decodeGrant, decodeIdentity } = require('../src/features/session/contracts.ts');
const identity = { issuer: 'test-issuer', subject: 'dev:alice' };
const grant = () => ({ accessToken: 'test.only.token', tokenType: 'Bearer', identity, expiresAt: new Date(Date.now()+60000).toISOString() });
const json = (data, status=200) => new Response(JSON.stringify(data), {status});
const tick = () => new Promise(resolve => setImmediate(resolve));
function setup(t, send, now) { const store=createSessionStore({baseUrl:'https://api.example.com',fetch:send,retries:0},now);t.after(()=>store.dispose());return store; }
const normal = async url => url.endsWith('/logout') ? new Response(null,{status:204}) : json(url.endsWith('/identity') ? identity : grant());
test('contract decoders reject malformed grants and identities',()=>{
  for(const value of [null,{},[],{issuer:'x',subject:' '},{issuer:'x',subject:'a\n'},{issuer:'x',subject:'x'.repeat(129)}]) assert.throws(()=>decodeIdentity(value));
  for(const change of [{tokenType:'Basic'},{accessToken:'not-a-token'},{expiresAt:'invalid'},{identity:{subject:'a'}}]) assert.throws(()=>decodeGrant({...grant(),...change}));
});
test('Guest cannot call protected transport, and missing config keeps Guest shell available',async t=>{
  let calls=0;const s=setup(t,async()=>{calls++;return json({});});await assert.rejects(s.request('/private',{decode:x=>x}),{status:401});assert.equal(calls,0);
  const empty=createSessionStore({});t.after(()=>empty.dispose());assert.equal(empty.getSnapshot().status,'guest');await empty.login('test','synthetic-secret');assert.equal(empty.getSnapshot().status,'guest');
});
test('login verifies REST identity before active; token/credential never enter snapshot',async t=>{
  const s=setup(t,normal);await s.login('test','synthetic-secret');assert.equal(s.getSnapshot().status,'active');assert.deepEqual(s.getSnapshot().identity,identity);
  assert(!JSON.stringify(s.getSnapshot()).includes('test.only.token'));assert(!JSON.stringify(s.getSnapshot()).includes('synthetic-secret'));await s.logout();assert.equal(s.getSnapshot().status,'guest');
});
test('mismatched or non-DEV identity never activates',async t=>{
  for(const subject of ['dev:other','production-user']) {const s=setup(t,async url=>url.endsWith('/identity')?json({...identity,subject}):normal(url));await s.login('test','synthetic-secret');assert.equal(s.getSnapshot().status,'guest');}
});
test('invalid credentials, disabled service and rate rejection stay Guest with safe reasons',async t=>{
  for(const [status,reason] of [[401,'denied'],[404,'unavailable'],[429,'connection']]) {let calls=0;const s=setup(t,async()=>{calls++;return new Response('private-response',{status});});await s.login('test','synthetic-secret');assert.equal(s.getSnapshot().reason,reason);assert.equal(calls,1);assert(!JSON.stringify(s.getSnapshot()).includes('private-response'));}
});
test('late login cannot restore identity after logout',async t=>{
  let resolve;const pending=new Promise(r=>{resolve=r;});const s=setup(t,async url=>url.endsWith('/dev-session')?pending:normal(url));
  const login=s.login('test','synthetic-secret');await tick();await s.logout();resolve(json(grant()));await login;assert.equal(s.getSnapshot().status,'guest');
});
test('double-submit does not issue concurrent logins',async t=>{
  let resolve,calls=0;const pending=new Promise(r=>{resolve=r;});const s=setup(t,async url=>{if(url.endsWith('/dev-session')){calls++;return pending;}return normal(url);});
  const login=s.login('test','synthetic-secret');await tick();await s.login('test','synthetic-secret');resolve(json(grant()));await login;assert.equal(calls,1);
});
test('exact expiry blocks requests even before timer callback runs',async t=>{
  let now=Date.now();const end=now+60000;const s=setup(t,async url=>url.endsWith('/dev-session')?json({...grant(),expiresAt:new Date(end).toISOString()}):normal(url),()=>now);
  await s.login('test','synthetic-secret');now=end;await assert.rejects(s.request('/private',{decode:x=>x}),{status:401});assert.equal(s.getSnapshot().reason,'expired');
});
test('logout aborts pending requests and ignores late responses',async t=>{
  let resolve,requestSignal;const pending=new Promise(r=>{resolve=r;});const s=setup(t,async(url,init)=>{if(url.endsWith('/private')){requestSignal=init.signal;return pending;}return normal(url);});
  await s.login('test','synthetic-secret');const request=s.request('/private',{decode:x=>x});await tick();const rejection=assert.rejects(request,{kind:'cancelled'});await s.logout();assert.equal(requestSignal.aborted,true);resolve(json({private:'late'}));await rejection;
});
test('401 resets current identity; private cache is never reused across sessions',async t=>{
  let calls=0;const s=setup(t,async url=>url.endsWith('/private')?json({n:++calls}):url.endsWith('/denied')?new Response(null,{status:401}):normal(url));
  await s.login('test','synthetic-secret');assert.deepEqual(await s.request('/private',{decode:x=>x,cacheTtlMs:60000}),{n:1});assert.deepEqual(await s.request('/private',{decode:x=>x,cacheTtlMs:60000}),{n:2});
  await assert.rejects(s.request('/denied',{decode:x=>x}),{status:401});assert.equal(s.getSnapshot().status,'guest');
});
test('resume validates live session and fails closed after revocation/network loss',async t=>{
  let denied=false;const s=setup(t,async url=>url.endsWith('/identity')&&denied?new Response(null,{status:401}):normal(url));await s.login('test','synthetic-secret');await s.restore();assert.equal(s.getSnapshot().status,'active');denied=true;await s.restore();assert.equal(s.getSnapshot().status,'guest');
});
test('recreating the store restores Guest and has no persisted bearer',async t=>{
  const first=setup(t,normal);await first.login('test','synthetic-secret');const second=setup(t,normal);assert.equal(second.getSnapshot().status,'guest');assert.equal(second.getServerSnapshot().status,'guest');
});
test('real HTTP transport sends bearer only to protected calls and revokes on logout',async t=>{
  let active=false;const received=[];const server=http.createServer((req,res)=>{received.push({path:req.url,auth:req.headers.authorization});res.setHeader('Content-Type','application/json');
    if(req.url==='/api/customer/dev-session'){active=true;res.end(JSON.stringify(grant()));}
    else if(req.url==='/api/customer/dev-session/logout'){active=false;res.writeHead(204);res.end();}
    else if(active&&req.headers.authorization==='Bearer test.only.token')res.end(JSON.stringify(identity));else{res.writeHead(401);res.end('{}');}});
  server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
  const store=createSessionStore({baseUrl:'http://127.0.0.1:'+server.address().port,allowLocalHttp:true,retries:0});t.after(()=>store.dispose());
  await store.login('test','synthetic-secret');assert.equal(store.getSnapshot().status,'active');await store.logout();assert.equal(active,false);
  assert.equal(received[0].auth,undefined);assert(received.slice(1).every(r=>r.auth==='Bearer test.only.token'));
});

test('network loss during resume clears the bearer and blocks later private calls',async t=>{
  let offline=false;const s=setup(t,async url=>{if(offline)throw Error('network-only-test');return normal(url);});await s.login('test','synthetic-secret');offline=true;await s.restore();assert.equal(s.getSnapshot().status,'guest');await assert.rejects(s.request('/private',{decode:x=>x}),{status:401});
});
test('stale private 401 during resume cannot clear the revalidated session',async t=>{
  let resolve;const pending=new Promise(r=>{resolve=r;});const s=setup(t,async url=>url.endsWith('/private')?pending:normal(url));await s.login('test','synthetic-secret');
  const request=s.request('/private',{decode:x=>x});const rejected=assert.rejects(request,{kind:'cancelled'});await tick();await s.restore();resolve(new Response(null,{status:401}));await rejected;assert.equal(s.getSnapshot().status,'active');
});
