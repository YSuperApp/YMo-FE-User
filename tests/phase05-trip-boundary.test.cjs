const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createTripClient}=require('../src/features/trips/trip-client.ts');

const id='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',other='aaaaaaaa-bbbb-cccc-dddd-ffffffffffff';
const trip={id,tripCode:'FIXTURE-CASH',status:'completed',version:5,serviceId:'car4',pickupLabel:'Fixture pickup',destinationLabel:'Fixture dropoff',
  distanceMeters:1000,durationSeconds:120,amount:30000,currency:'VND',paymentMethod:'cash',paymentStatus:'paid',
  createdAt:'2026-12-30T01:00:00Z',updatedAt:'2026-12-30T01:05:00Z',
  receipt:{completedAt:'2026-12-30T01:05:00Z',paidAt:'2026-12-30T01:05:00Z',driver:null}};
test('malformed trip IDs do not reach the API for detail, cancel or rating',()=>{
  let calls=0;
  const client=createTripClient(()=>{calls++;throw Error('unexpected transport');});
  for(const bad of ['','../other','a/b','%2f','//evil.invalid',id+'?scope=other',id+'#x',null]){
    assert.throws(()=>client.detail(bad),/INVALID_TRIP/);
    assert.throws(()=>client.cancel(bad),/INVALID_TRIP/);
    assert.throws(()=>client.rate(bad,{stars:5,comment:null}),/INVALID_TRIP/);
  }
  assert.equal(calls,0);
});
test('detail and cancel only accept the requested trip ID; a mismatched decoded receipt is rejected',async()=>{
  const calls=[];
  const client=createTripClient(async(path,options)=>{
    calls.push([path,options.method??'GET']);
    return options.decode({...trip,id:other});
  });
  await assert.rejects(client.detail(id),/INVALID_TRIP/);
  await assert.rejects(client.cancel(id),/INVALID_TRIP/);
  assert.deepEqual(calls,[['/api/customer/trips/'+id,'GET'],['/api/customer/trips/'+id+'/cancel','POST']]);
});
test('same canonical GUID preserves valid cash receipt and cancellation',async()=>{
  const client=createTripClient(async(path,options)=>options.decode(path.endsWith('/cancel')?
    {...trip,status:'cancelled',paymentStatus:'cancelled',receipt:null}:trip));
  const result=await client.detail(id.toUpperCase());
  assert.equal(result.id,id);
  assert.equal(result.receipt.paidAt,trip.receipt.paidAt);
  assert.equal(result.paymentMethod,'cash');
  const cancelled=await client.cancel(id);
  assert.equal(cancelled.status,'cancelled');
  assert.equal(cancelled.id,id);
});
