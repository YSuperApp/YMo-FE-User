// Synthetic provider response only; app never calculates fares with this fixture.
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type','Content-Type':'application/json'};
const encoded='_p~iF~ps|U_ulLnnqC_mqNvxq`@';
let counter=0;
function preview(mode,meters=6000,seconds=800, outcome='success', expiresIn=300000) {
 const route={travelMode:mode,distanceMeters:meters,durationSeconds:seconds,encodedPolyline:encoded};
 if(outcome==='no-route')return {route:null,quotes:[],fareStatus:'no-route',fareSource:'none'};
 if(outcome==='fare-unavailable')return {route,quotes:[],fareStatus:'unavailable',fareSource:'tariff-mismatch'};
 const distance=Math.max(2000,meters);
 const rates={motorbike:[6,5.5,5],car4:[14,12,10],car7:[16,14,12]};
 const fare=serviceId=>{const r=rates[serviceId];return Math.round(Math.min(distance,5000)*r[0]+Math.max(0,Math.min(distance,15000)-5000)*r[1]+Math.max(0,distance-15000)*r[2]);};
 const expiresAt=new Date(Date.now()+expiresIn).toISOString();
 const quotes=(mode==='DRIVE'?['car4','car7']:['motorbike']).map(serviceId=>({quoteId:'test-only-quote-token-'+ (++counter), serviceId, amount:fare(serviceId),currency:'VND',expiresAt}));
 return {route,quotes,fareStatus:'available',fareSource:'database',minimumBillableDistanceMeters:2000};
}
function fulfill(route, outcome='success') {
 if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
 const input=route.request().postDataJSON();
 return route.fulfill({status:200,headers,body:JSON.stringify(require('./confirmed-places.cjs').attachRoute(preview(input.travelMode,6000,800,outcome),input,input.travelMode))});
}
module.exports={headers,preview,fulfill};
