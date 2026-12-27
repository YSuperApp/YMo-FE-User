// Synthetic public place choices. Never query a live map service from fixture tests.
const {headers}=require('./quotes.cjs');
const origin={latitude:10.84077,longitude:106.81004};
const destination={latitude:10.859,longitude:106.829};
const places=new Map();
function pointFor(label) {
  if(!places.has(label)) {
    const index=places.size;
    places.set(label,index===0?origin:{latitude:destination.latitude+(index-1)*0.002,longitude:destination.longitude});
  }
  return places.get(label);
}
function reset(){places.clear();}
function fulfillPlace(route) {
  const req=route.request();
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  const data=req.postDataJSON();
  if(req.url().endsWith('/autocomplete')) {
    const label=data.query.replace(/ x$/,'');
    pointFor(label);
    return route.fulfill({headers,body:JSON.stringify({suggestions:[{placeId:label,label}]})});
  }
  if(req.url().endsWith('/details'))return route.fulfill({headers,body:JSON.stringify({placeId:data.placeId,address:data.placeId,...pointFor(data.placeId)})});
  return route.fulfill({headers,body:JSON.stringify({location:null})});
}
async function choose(page,field,label) {
  await page.getByRole('combobox',{name:field,exact:true}).fill(label+' x');
  await page.getByRole('option',{name:label,exact:true}).click();
  await page.waitForFunction(({field,label})=>document.querySelector('input[aria-label='+JSON.stringify(field)+']')?.value===label,{field,label});
}
function encodePath(points){
  let lastLat=0,lastLng=0,result='';
  function part(delta){let value=delta<0?-(delta*2)-1:delta*2;while(value>=32){result+=String.fromCharCode((value%32|32)+63);value=Math.floor(value/32);}result+=String.fromCharCode(value+63);}
  for(const point of points){let lat=Math.round(point.latitude*1e5),lng=Math.round(point.longitude*1e5);part(lat-lastLat);part(lng-lastLng);lastLat=lat;lastLng=lng;}
  return result;
}
function attachRoute(preview,request,mode){
  if(!preview.route)return preview;
  const a=request.origin,b=request.destination;
  if(a.latitude===undefined||b.latitude===undefined)throw Error('Expected confirmed coordinates');
  const mid={latitude:(a.latitude+b.latitude)/2,longitude:(a.longitude+b.longitude)/2};
  preview.route.encodedPolyline=encodePath(mode==='DRIVE'?[a,b]:[a,mid,b]);
  return preview;
}
module.exports={origin,destination,pointFor,reset,fulfillPlace,choose,encodePath,attachRoute};
