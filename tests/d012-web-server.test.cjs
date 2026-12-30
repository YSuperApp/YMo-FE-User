const {test}=require('node:test');const assert=require('node:assert/strict');const {randomBytes}=require('node:crypto');
const {createD012Server}=require('../src/integrations/superapp/server.ts');
const ORIGIN='https://ymo-fe-user.vercel.app',HOST='https://ysuper-fe-dev.vercel.app',BE='https://ymo-be-devt.onrender.com';
const rand=()=>randomBytes(32).toString('base64url');
const env={YMO_SUPERAPP_ENABLED:'true',YMO_SSO_BFF_KEY:rand(),YMO_SSO_COOKIE_KEY:rand()};
const req=(p,init)=>new Request(ORIGIN+'/api/superapp/'+p,init);
const cookie=(r,name)=>r.headers.getSetCookie().find(x=>x.startsWith(name+'=')).split(';')[0];
const same={'Origin':ORIGIN,'X-YMo-Bff':'1'};
test('disabled/no origin, wrong state, and full isolated callback/bootstrap/revoke',async()=>{
 const now=Date.now(),lease=rand();let calls=0;const server=createD012Server({env,clock:()=>now,fetcher:async(url,init)=>{
  calls++;assert.equal(init.headers.Authorization,'YMo-Web-Bff '+env.YMO_SSO_BFF_KEY);const body=JSON.parse(init.body);
  if(url===BE+'/api/customer/superapp/exchange'){assert.equal(body.client,'ymo-web-dev');assert.equal(body.redirect,ORIGIN+'/api/superapp/callback');assert.equal(body.verifier.length,43);assert(!Object.hasOwn(body,'subject'));return Response.json({accessToken:lease,tokenType:'Bearer',expiresAt:new Date(now+60000).toISOString(),identity:{issuer:'https://ysuper-be-dev.onrender.com/',subject:'00000000-0000-4000-8000-000000000001'}});}
  assert.equal(url,BE+'/api/customer/superapp/revoke');assert.equal(body.lease,lease);return new Response(null,{status:204});
 }});
 assert.equal((await createD012Server({env:{}})(req('start'),'start')).status,404);
 const start=await server(req('start'),'start');assert.equal(start.status,303);const target=new URL(start.headers.get('location'));assert.equal(target.origin,HOST);assert.equal(target.searchParams.get('method'),'S256');assert(!target.searchParams.has('verifier'));
 const tx=cookie(start,'__Host-ymo-d012-tx');const code=rand();assert.equal((await server(req('callback?code='+code+'&state='+rand(),{headers:{cookie:tx}}),'callback')).status,400);assert.equal(calls,0);
 const cb=await server(req('callback?code='+code+'&state='+target.searchParams.get('state'),{headers:{cookie:tx}}),'callback');assert.equal(cb.status,303);assert.equal(cb.headers.get('location'),ORIGIN+'/?superapp=resume');assert(!cb.headers.get('location').includes(lease));assert.equal(calls,1);
 const boot=cookie(cb,'__Host-ymo-d012-bootstrap');assert(!boot.includes(lease));
 assert.equal((await server(req('bootstrap',{method:'POST',headers:{cookie:boot,'X-YMo-Bff':'1',Origin:'https://foreign.example.invalid'}}),'bootstrap')).status,400);
 assert.equal((await server(req('bootstrap',{method:'POST',headers:{...same,cookie:boot},body:'x'}),'bootstrap')).status,400);
 const res=await server(req('bootstrap',{method:'POST',headers:{...same,cookie:boot},body:''}),'bootstrap');assert.equal(res.status,200);assert.equal((await res.json()).accessToken,lease);assert(res.headers.getSetCookie().some(x=>x.includes('Max-Age=0')));
 const revoked=await server(req('revoke',{method:'POST',headers:{...same,'Content-Type':'application/json'},body:JSON.stringify({lease})}),'revoke');assert.equal(revoked.status,200);assert.equal(calls,2);
});
