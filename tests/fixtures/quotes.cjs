// Synthetic provider response only; app never calculates fares with this fixture.
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type','Content-Type':'application/json'};
const encoded='_p~iF~ps|U_ulLnnqC_mqNvxq`@';
let counter=0;
function preview(mode,meters=6000,seconds=800, outcome='success', expiresIn=300000) {
 const route={travelMode:mode,distanceMeters:meters,durationSeconds:seconds,encodedPolyline:encoded};
 if(outcome==='no-route')return {route:null,quotes:[],fareStatus:'no-route',fareSource:'none'};
 if(outcome==='fare-unavailable')return {route,quotes:[],fareStatus:'unavailable',fareSource:'tariff-mismatch'};
 const amount=mode==='DRIVE'?Math.min(meters,5000)*12+Math.max(0,Math.min(meters,15000)-5000)*15+Math.max(0,meters-15000)*13:Math.min(meters,5000)*5+Math.max(0,meters-5000)*10;
 const expiresAt=new Date(Date.now()+expiresIn).toISOString();
 const quotes=(mode==='DRIVE'?['car4','car7']:['motorbike']).map(serviceId=>({quoteId:'test-only-quote-token-'+ (++counter), serviceId, amount,currency:'VND',expiresAt}));
 return {route,quotes,fareStatus:'available',fareSource:'database'};
}
function fulfill(route, outcome='success') {
 if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
 return route.fulfill({status:200,headers,body:JSON.stringify(preview(route.request().postDataJSON().travelMode,6000,800,outcome))});
}
module.exports={headers,preview,fulfill};
