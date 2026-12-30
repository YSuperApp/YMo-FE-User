const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createSessionStore } = require('../src/features/session/session-store.ts');
const { unavailableSuperAppAdapter } = require('../src/integrations/superapp/session-adapter.ts');
const identity = { issuer: 'https://ysuper-be-dev.onrender.com/', subject: '00000000-0000-4000-8000-000000000001' };
const opaqueLease = 'A'.repeat(43);
const json = (data, status=200) => new Response(JSON.stringify(data), {status});
const tick = () => new Promise(resolve => setImmediate(resolve));
function setup(t, fetcher, options={}) {
  const store=createSessionStore({baseUrl:'https://api.example.com',retries:0,fetch:fetcher|| (async()=>json(identity)),...options});
  t.after(()=>store.dispose());return store;
}
function host(options={}) {
  let listener, releases=0, detached=0, acquired=0;
  const lease={accessToken:opaqueLease,tokenType:'Bearer',expiresAt:new Date(Date.now()+60000).toISOString(),identity,
    revoke:async()=>{releases++;}};
  const adapter={available:true,acquire:async()=>{acquired++;return lease;},onRevoked:fn=>{listener=fn;return()=>{detached++;};},...options};
  return {adapter,lease,trigger:()=>listener?.(),get oldCallback(){return listener;},get releases(){return releases;},get detached(){return detached;},get acquired(){return acquired;}};
}
test('unavailable production stub makes no request and cannot activate a session',async t=>{
  let calls=0;const s=setup(t,async()=>{calls++;return json(identity);});assert.equal(unavailableSuperAppAdapter.available,false);
  assert.equal(await s.connectSuperApp(),false);assert.equal(s.getSnapshot().status,'guest');assert.equal(calls,0);
  await assert.rejects(unavailableSuperAppAdapter.acquire(new AbortController().signal));
});
test('unsupported host preserves an existing DEV session',async t=>{
  const dev={...identity,subject:'dev:alice'};const s=setup(t,async url=>json(url.endsWith('/identity')?dev:{accessToken:'synthetic.dev.token',tokenType:'Bearer',expiresAt:new Date(Date.now()+60000).toISOString(),identity:dev}));
  await s.login('test','synthetic-only-secret');assert.equal(await s.connectSuperApp(),false);assert.equal(s.getSnapshot().status,'active');assert.equal(s.getSnapshot().mode,'dev');
});
test('lease becomes active only after YMo REST verifies the exact identity',async t=>{
  const h=host();let headers;const s=setup(t,async(url,input)=>{headers=input.headers;return json(identity);});assert.equal(await s.connectSuperApp(h.adapter),true);
  assert.equal(headers.get('Authorization'),'Bearer '+opaqueLease);assert.equal(s.getSnapshot().mode,'superapp');assert.deepEqual(s.getSnapshot().identity,identity);
  assert(!JSON.stringify(s.getSnapshot()).includes(opaqueLease));
});
test('host logout uses lease revoke and never calls DEV logout endpoint',async t=>{
  const urls=[];const h=host();const s=setup(t,async url=>{urls.push(url);return json(identity);});await s.connectSuperApp(h.adapter);await s.logout();
  assert.equal(h.releases,1);assert.equal(h.detached,1);assert.equal(s.getSnapshot().status,'guest');assert(urls.every(url=>!url.endsWith('/logout')));
});
test('REST ownership mismatch or authorization failure rejects and releases candidate',async t=>{
  for(const response of [()=>json({...identity,subject:'customer:other'}),()=>new Response(null,{status:401}),()=>json({...identity,issuer:'other-issuer'})]){
    const h=host(),s=setup(t,async()=>response());assert.equal(await s.connectSuperApp(h.adapter),false);assert.equal(h.releases,1);assert.equal(s.getSnapshot().status,'guest');
  }
});
test('expired or unsafe lease and missing revoke fail before identity call',async t=>{
  for(const change of [{expiresAt:new Date(Date.now()-1000).toISOString()},{expiresAt:new Date(Date.now()+3600000).toISOString()},{accessToken:'not-a-grant'},{revoke:null}]){
    const h=host();Object.assign(h.lease,change);let calls=0;const s=setup(t,async()=>{calls++;return json(identity);});assert.equal(await s.connectSuperApp(h.adapter),false);assert.equal(calls,0);assert.equal(s.getSnapshot().status,'guest');
  }
});
test('revocation clears active state and aborts private requests',async t=>{
  let resolve,signal;const pending=new Promise(r=>{resolve=r;});const h=host();const s=setup(t,async(url,input)=>{if(url.endsWith('/private')){signal=input.signal;return pending;}return json(identity);});await s.connectSuperApp(h.adapter);
  const request=s.request('/private',{decode:x=>x});const denied=assert.rejects(request,{kind:'cancelled'});await tick();h.trigger();assert.equal(signal.aborted,true);resolve(json({private:'late'}));await denied;assert.equal(s.getSnapshot().status,'guest');
});
test('revocation during acquire fences and releases a late lease',async t=>{
  let resolve;const pending=new Promise(r=>{resolve=r;});const h=host({acquire:()=>pending}),s=setup(t);const connecting=s.connectSuperApp(h.adapter);await tick();h.trigger();assert.equal(await connecting,false);resolve(h.lease);await tick();await tick();assert.equal(h.releases,1);assert.equal(s.getSnapshot().status,'guest');
});
test('logout during REST validation cannot be undone by the response',async t=>{
  let resolve;const pending=new Promise(r=>{resolve=r;});const h=host(),s=setup(t,()=>pending);const connecting=s.connectSuperApp(h.adapter);await tick();await s.logout();resolve(json(identity));assert.equal(await connecting,false);assert.equal(h.releases,1);assert.equal(s.getSnapshot().status,'guest');
});
test('old callback cannot revoke a replacement identity',async t=>{
  const first=host(),next=host(),s=setup(t);await s.connectSuperApp(first.adapter);const stale=first.oldCallback;await s.connectSuperApp(next.adapter);stale();assert.equal(first.releases,1);assert.equal(s.getSnapshot().status,'active');assert.equal(next.releases,0);
});
test('host acquisition is bounded even if adapter ignores abort',async t=>{
  const h=host({acquire:()=>new Promise(()=>{})}),s=setup(t,undefined,{timeoutMs:10});assert.equal(await s.connectSuperApp(h.adapter),false);assert.equal(s.getSnapshot().status,'guest');assert.equal(h.detached,1);
});
test('synchronous revocation during subscription prevents acquire',async t=>{
  let calls=0,detached=0;const h=host({acquire:async()=>{calls++;throw Error('must not run');},onRevoked:fn=>{fn();return()=>{detached++;};}}),s=setup(t);assert.equal(await s.connectSuperApp(h.adapter),false);assert.equal(calls,0);assert.equal(detached,1);
});
test('broken subscription or revoke never retains local authenticated state',async t=>{
  const bad=host({onRevoked:()=>{throw Error('private-adapter-detail');}}),s=setup(t);assert.equal(await s.connectSuperApp(bad.adapter),false);assert(!JSON.stringify(s.getSnapshot()).includes('private-adapter-detail'));
  const h=host();h.lease.revoke=async()=>{throw Error('private-revoke-detail');};await s.connectSuperApp(h.adapter);await s.logout();assert.equal(s.getSnapshot().status,'guest');assert(!JSON.stringify(s.getSnapshot()).includes('private-revoke-detail'));
});
test('double connect starts one host acquisition',async t=>{
  let resolve,calls=0;const pending=new Promise(r=>{resolve=r;});const h=host({acquire:()=>{calls++;return pending;}}),s=setup(t);const first=s.connectSuperApp(h.adapter);await tick();assert.equal(await s.connectSuperApp(h.adapter),false);resolve(h.lease);assert.equal(await first,true);assert.equal(calls,1);
});

test('remote revoke still applies after resume and invokes backend lease revocation',async t=>{
  const h=host(),s=setup(t);await s.connectSuperApp(h.adapter);await s.restore();assert.equal(s.getSnapshot().status,'active');h.trigger();await tick();assert.equal(s.getSnapshot().status,'guest');assert.equal(h.releases,1);assert.equal(h.detached,1);
});
