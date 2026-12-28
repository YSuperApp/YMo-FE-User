const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createPickupFlowStore}=require('../src/features/pickup/pickup-flow-store.ts');
const destination={label:'Nhà thờ Đức Bà',latitude:10.7798,longitude:106.699,placeId:'landmark',address:'Quận 1',source:'search'};
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};};
test('destination survives navigation and tab refresh without becoming a completed journey',()=>{
 const tab=storage();const first=createPickupFlowStore(()=>tab,()=>1000);first.restore();
 first.start(destination.label,destination);
 const next=createPickupFlowStore(()=>tab,()=>2000);next.restore();
 assert.equal(next.getSnapshot().pending.destination,destination.label);
 assert.deepEqual(next.getSnapshot().pending.destinationPlace,destination);
 assert.equal(next.getSnapshot().pending.pickupPlace,undefined);
 const pickup={...destination,latitude:10.77,label:'Điểm đón đã chọn',source:'map'};
 next.setPickup(pickup);assert.equal(next.getSnapshot().pending.destination,destination.label);
 const third=createPickupFlowStore(()=>tab,()=>3000);third.restore();assert.deepEqual(third.getSnapshot().pending.pickupPlace,pickup);
 third.start('Ga Sài Gòn');assert.equal(third.getSnapshot().pending.pickupPlace,undefined);
});
test('empty, oversized, stale and corrupted drafts are rejected; storage failure keeps in-memory flow',()=>{
 const tab=storage(),first=createPickupFlowStore(()=>tab,()=>1000);first.restore();
 assert.equal(first.start('  '),false);assert.equal(first.start('a'.repeat(201)),false);
 first.start('Ga Sài Gòn',destination);assert.equal(first.getSnapshot().pending.destinationPlace,undefined);
 const expired=createPickupFlowStore(()=>tab,()=>1000+1800001);expired.restore();assert.equal(expired.getSnapshot().pending,null);
 const blocked={getItem(){throw Error();},setItem(){throw Error();},removeItem(){throw Error();}};
 const safe=createPickupFlowStore(()=>blocked);assert.doesNotThrow(()=>safe.restore());assert.equal(safe.start('Ga Sài Gòn'),true);
 safe.setPickup({...destination,latitude:999});assert.equal(safe.getSnapshot().pending.pickupPlace,undefined);
 const bad=createPickupFlowStore(()=>({getItem:()=>'{',removeItem(){}}));assert.doesNotThrow(()=>bad.restore());assert.equal(bad.getSnapshot().pending,null);
});
