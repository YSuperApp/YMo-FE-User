const {test}=require('node:test');
const assert=require('node:assert/strict');
const {decodeGrant,decodeSuperAppGrant,YSUPER_DEV_ISSUER,YMO_LEASE_MAX_MS}=require('../src/features/session/contracts.ts');
const now=Date.now();
const grant={accessToken:'A'.repeat(43),tokenType:'Bearer',expiresAt:new Date(now+60000).toISOString(),identity:{issuer:YSUPER_DEV_ISSUER,subject:'00000000-0000-4000-8000-000000000001'}};
test('D-012 opaque YMo candidate and exact canonical identity (not authentication)',()=>{
  assert.deepEqual(decodeSuperAppGrant(grant,now),grant);
  assert.throws(()=>decodeGrant(grant));
  const dev={...grant,accessToken:'fixture.dev.jwt',identity:{issuer:'legacy',subject:'dev:alice'}};
  assert.deepEqual(decodeGrant(dev),dev);
  assert.throws(()=>decodeSuperAppGrant(dev,now));
});
test('D-012 rejects wrong issuer/subject/empty UUID, JWT, oversize and wrong scheme',()=>{
  for (const v of [
    {...grant,identity:{...grant.identity,issuer:'https://foreign.example.invalid/'}},
    {...grant,identity:{...grant.identity,subject:'dev:alice'}},
    {...grant,identity:{...grant.identity,subject:'00000000-0000-0000-0000-000000000000'}},
    {...grant,accessToken:'fixture.host.jwt'},
    {...grant,accessToken:'A'.repeat(44)},
    {...grant,tokenType:'Basic'}
  ]) assert.throws(()=>decodeSuperAppGrant(v,now));
});
test('D-012 expiry boundary and maximum 5-minute lease',()=>{
  for (const expiry of [now-1,now,now+YMO_LEASE_MAX_MS+1]) {
    assert.throws(()=>decodeSuperAppGrant({...grant,expiresAt:new Date(expiry).toISOString()},now));
  }
  assert.doesNotThrow(()=>decodeSuperAppGrant({...grant,expiresAt:new Date(now+YMO_LEASE_MAX_MS).toISOString()},now));
});
test('D-012 clears the resume hint through routing even when startup rewrites browser history',async t=>{
  const {webD012Adapter}=require('../src/integrations/superapp/web-adapter.ts');
  const home='https://ymo-fe-user.vercel.app/';
  const resume=new URL('?superapp=resume',home);
  let location=new URL(resume);
  const originalWindow=globalThis.window;
  t.after(()=>{
    if(originalWindow===undefined)delete globalThis.window;
    else globalThis.window=originalWindow;
  });
  globalThis.window={
    get location(){return location;},
    history:{replaceState(_state,_unused,path){location=new URL(path,home);}},
  };
  const fetchMock=t.mock.method(globalThis,'fetch',async(path,options)=>{
    assert.equal(path,'/api/superapp/bootstrap');
    assert.equal(options.method,'POST');
    return Response.json(grant);
  });
  // Expo Router can apply its initial URL after a child effect starts the SSO bootstrap.
  queueMicrotask(()=>{location=new URL(resume);});
  const adapter=webD012Adapter(()=>queueMicrotask(()=>{location=new URL(home);}));
  assert.equal(adapter.available,true);
  const session=await adapter.acquire(new AbortController().signal);
  assert.equal(location.href,home);
  assert.equal(session.accessToken,grant.accessToken);
  await assert.rejects(adapter.acquire(new AbortController().signal),/already attempted/);
  assert.equal(fetchMock.mock.callCount(),1);
});
