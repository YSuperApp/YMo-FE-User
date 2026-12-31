const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const {profileOwnership,DEV_YMO_WEB_ORIGIN}=require('../src/features/account/profile-ownership.ts');
const {AppRoutes,PrimaryNavigation}=require('../src/navigation/routes.ts');

test('host-managed profile uses fixed DEV destination without credentials or return parameters',()=>{
  const value=profileOwnership({status:'active',mode:'superapp',accessToken:'fixture-not-for-url',identity:{subject:'fixture'}},DEV_YMO_WEB_ORIGIN);
  assert.deepEqual(value,{kind:'host',href:'https://ysuper-fe-dev.vercel.app/profile'});
  const url=new URL(value.href);
  assert.equal(url.search,'');assert.equal(url.hash,'');assert.equal(url.username,'');assert.equal(url.password,'');
});
test('preview, native and spoofed origins cannot select a host destination or local editor',()=>{
  for(const origin of [null,'http://ymo-fe-user.vercel.app','https://ymo-fe-user.vercel.app.evil.invalid','https://preview.vercel.app','https://ymo-fe-user.vercel.app:444','https://ymo-fe-user.vercel.app/']){
    assert.deepEqual(profileOwnership({status:'active',mode:'superapp'},origin),{kind:'host',href:null});
  }
});
test('guest, pending and unknown modes never select an editable profile; legacy DEV fixture remains local',()=>{
  for(const status of ['guest','signing-in','validating'])for(const mode of ['superapp','dev',undefined]){
    assert.deepEqual(profileOwnership({status,mode},DEV_YMO_WEB_ORIGIN),{kind:'none'});
  }
  assert.deepEqual(profileOwnership({status:'active'},DEV_YMO_WEB_ORIGIN),{kind:'none'});
  assert.deepEqual(profileOwnership({status:'active',mode:'future'},DEV_YMO_WEB_ORIGIN),{kind:'none'});
  assert.deepEqual(profileOwnership({status:'active',mode:'dev'},DEV_YMO_WEB_ORIGIN),{kind:'local-dev'});
});
test('one history destination; old wallet resolves only to internal history fallback',()=>{
  assert.equal(AppRoutes.legacyWallet.href,'/wallet');
  assert.deepEqual(PrimaryNavigation.map(x=>x.route.href),['/','/schedule','/history']);
  assert.equal(PrimaryNavigation.filter(x=>x.route.href==='/history').length,1);
  const read=p=>readFileSync(p,'utf8');
  assert.match(read('src/components/app-tabs.tsx'),/name=\{AppRoutes\.legacyWallet\.name\} options=\{\{ href: null \}\}/);
  assert.match(read('src/components/app-tabs.web.tsx'),/name=\{AppRoutes\.legacyWallet\.name\}[^\n]*hidden/);
  assert.match(read('src/app/wallet.tsx'),/router\.replace\(AppRoutes\.history\.href\)/);
  assert.doesNotMatch(read('src/app/wallet.tsx'),/useLocalSearchParams|Linking\.openURL|location\.assign|\/api\//);
  assert.match(read('src/features/account/account-screen.tsx'),/ownership\.kind==='local-dev'&&focused&&.*<ProfilePanel/);
});
