const {test}=require('node:test');
const assert=require('node:assert/strict');
const {decodeProfile,normalizeDisplayName,createProfileClient}=require('../src/features/account/profile-client.ts');
test('optional Vietnamese display name canonicalizes ordinary spaces and can be removed',()=>{
 assert.equal(normalizeDisplayName('  Nguyễn Văn A  '),'Nguyễn Văn A');
 assert.equal(normalizeDisplayName('O’Neil - An 2'),'O’Neil - An 2');assert.equal(normalizeDisplayName(null),null);
 assert.equal(normalizeDisplayName('a'.repeat(80)).length,80);
 for(const value of ['','   ','a'.repeat(81),'A\n','A\t','<script>','\u202eA','A\u200b','---','👋'])assert.throws(()=>normalizeDisplayName(value));
});
test('profile decoder accepts only canonical displayName, never owner or credentials',()=>{
 assert.deepEqual(decodeProfile({displayName:null}),{displayName:null});
 assert.deepEqual(decodeProfile({displayName:'Tên thử'}),{displayName:'Tên thử'});
 for(const value of [null,{},[],{displayName:32},{displayName:' X '},{displayName:'X\n'},{displayName:'X',subject:'another'}])assert.throws(()=>decodeProfile(value));
});
test('profile client reads and writes same owner-bound URL with no identity fields or storage',async()=>{
 let calls=[];const client=createProfileClient(async (path,input)=>{calls.push({path,input});return input.decode({displayName:input.body?.displayName??null});});
 await client.read();await client.update(' Tên mới ');await client.update(null);
 assert.deepEqual(calls.map(c=>[c.path,c.input.method??'GET',c.input.body]),[
 ['/api/customer/profile','GET',undefined],['/api/customer/profile','PUT',{displayName:'Tên mới'}],['/api/customer/profile','PUT',{displayName:null}]]);
 assert.throws(()=>client.update('bad\n'));
});
test('profile update fails closed for a mismatched response',async()=>{
 const client=createProfileClient(async(_,input)=>input.decode({displayName:'Tên khác'}));
 await assert.rejects(client.update('Tên muốn lưu'));
});
