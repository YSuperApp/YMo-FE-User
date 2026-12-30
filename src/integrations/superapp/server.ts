// Server-only Expo API routes. Never import into the browser bundle.
import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto';
const YMO='https://ymo-fe-user.vercel.app', BE='https://ymo-be-devt.onrender.com', HOST='https://ysuper-fe-dev.vercel.app';
const CALLBACK=YMO+'/api/superapp/callback', CLIENT='ymo-web-dev', ISS='https://ysuper-be-dev.onrender.com/';
const TX='__Host-ymo-d012-tx', BOOT='__Host-ymo-d012-bootstrap';
const opaque=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_-]{43}$/.test(v)&&Buffer.from(v,'base64url').toString('base64url')===v;
const random=()=>randomBytes(32).toString('base64url');const hash=(v:string)=>createHash('sha256').update(v).digest('base64url');
const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"};
const response=(status:number,data:unknown,cookies:string[]=[])=>{const h=new Headers({...headers,'Content-Type':'application/json'});for(const c of cookies)h.append('Set-Cookie',c);return new Response(JSON.stringify(data),{status,headers:h});};
const redirect=(url:string,cookies:string[]=[])=>{const h=new Headers({...headers,Location:url});for(const c of cookies)h.append('Set-Cookie',c);return new Response(null,{status:303,headers:h});};
const cookie=(name:string,value:string,ttl:number)=>`${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${ttl}`;
function readCookie(req:Request,name:string){const values=(req.headers.get('cookie')??'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(name+'=')).map(x=>x.slice(name.length+1));return values.length===1&&values[0].length<=3800?values[0]:null;}
function seal(key:Buffer,name:string,data:unknown){const nonce=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,nonce);cipher.setAAD(Buffer.from(YMO+'|'+name+'|v1'));const body=Buffer.concat([cipher.update(JSON.stringify(data)),cipher.final()]);return Buffer.concat([nonce,cipher.getAuthTag(),body]).toString('base64url');}
function open(key:Buffer,name:string,value:string|null):unknown{try{if(!value||value.length>3800||!/^[A-Za-z0-9_-]+$/.test(value))return null;const b=Buffer.from(value,'base64url');if(b.length<29||b.toString('base64url')!==value)return null;const d=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));d.setAAD(Buffer.from(YMO+'|'+name+'|v1'));d.setAuthTag(b.subarray(12,28));return JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]).toString());}catch{return null;}}
const object=(v:unknown):Record<string,unknown>|null=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:null;
function cfg(env:NodeJS.ProcessEnv){if(env.YMO_SUPERAPP_ENABLED!=='true'||!opaque(env.YMO_SSO_COOKIE_KEY)||!opaque(env.YMO_SSO_BFF_KEY)||env.YMO_SSO_COOKIE_KEY===env.YMO_SSO_BFF_KEY)return null;return {key:Buffer.from(env.YMO_SSO_COOKIE_KEY,'base64url'),bff:env.YMO_SSO_BFF_KEY};}
function post(req:Request){return req.method==='POST'&&req.headers.get('origin')===YMO&&req.headers.get('x-ymo-bff')==='1'&&(!req.headers.has('sec-fetch-site')||req.headers.get('sec-fetch-site')==='same-origin');}
function grant(v:unknown,now:number){const g=object(v),i=object(g?.identity);if(!g||!i||!opaque(g.accessToken)||g.tokenType!=='Bearer'||typeof g.expiresAt!=='string'||i.issuer!==ISS||typeof i.subject!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(i.subject)||i.subject==='00000000-0000-0000-0000-000000000000')return null;const end=Date.parse(g.expiresAt);if(!Number.isFinite(end)||end<=now||end-now>300000)return null;return {accessToken:g.accessToken,tokenType:'Bearer',expiresAt:g.expiresAt,identity:{issuer:ISS,subject:i.subject}};}
async function wire(bff:string,action:'exchange'|'revoke',body:unknown,fetcher:typeof fetch){return fetcher(BE+'/api/customer/superapp/'+action,{method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000),headers:{Authorization:'YMo-Web-Bff '+bff,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body)});}
async function boundedText(input:Request|Response,max:number){const size=input.headers.get('content-length');if(size!==null&&(!/^\d+$/.test(size)||Number(size)>max))throw Error();if(!input.body)return '';const r=input.body.getReader();let bytes=0;const chunks:Buffer[]=[];let timer:ReturnType<typeof setTimeout>|undefined;try{const timeout=new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error()),2000);});for(let i=0;i<32;i++){const item=await Promise.race([r.read(),timeout]);if(item.done)return Buffer.concat(chunks).toString('utf8');if((bytes+=item.value.byteLength)>max)throw Error();chunks.push(Buffer.from(item.value));}throw Error();}finally{clearTimeout(timer);void r.cancel().catch(()=>{});}}
export function createD012Server({env=process.env,fetcher=fetch,clock=Date.now}: {env?:NodeJS.ProcessEnv;fetcher?:typeof fetch;clock?:()=>number}={}){
 return async function handle(req:Request,action:'start'|'callback'|'bootstrap'|'revoke'){
  const url=new URL(req.url),settings=cfg(env);
  if(!settings||url.origin!==YMO||url.pathname!==`/api/superapp/${action}`)return response(404,{status:'disabled'});
  try{
   if(action==='start'){
    if(req.method!=='GET'||url.search)return response(400,{status:'rejected'});
    const verifier=random(),state=random(),nonce=random(),exp=clock()+120000;
    const host=new URL(HOST+'/api/miniapp-ymo');for(const [k,v] of Object.entries({client:CLIENT,redirect:CALLBACK,method:'S256',challenge:hash(verifier),state,nonce}))host.searchParams.set(k,v);
    return redirect(host.href,[cookie(TX,seal(settings.key,TX,{verifier,state,nonce,exp}),120),cookie(BOOT,'',0)]);
   }
   if(action==='callback'){
    const clear=cookie(TX,'',0),tx=object(open(settings.key,TX,readCookie(req,TX))),state=url.searchParams.get('state'),code=url.searchParams.get('code');
    if(req.method!=='GET'||Array.from(url.searchParams).length!==2||url.searchParams.getAll('state').length!==1||url.searchParams.getAll('code').length!==1||
     !opaque(code)||!opaque(state)||!tx||tx.state!==state||!opaque(tx.verifier)||!opaque(tx.nonce)||typeof tx.exp!=='number'||tx.exp<=clock()||tx.exp>clock()+120000)return response(400,{status:'rejected'},[clear]);
    const result=await wire(settings.bff,'exchange',{code,client:CLIENT,redirect:CALLBACK,verifier:tx.verifier,state,nonce:tx.nonce},fetcher);
    if(!result.ok)return response(401,{status:'unavailable'},[clear]);const body=await boundedText(result,8192);const g=grant(JSON.parse(body),clock());
    if(!g)return response(503,{status:'unavailable'},[clear]);
    return redirect(YMO+'/?superapp=resume',[clear,cookie(BOOT,seal(settings.key,BOOT,{grant:g,exp:clock()+30000}),30)]);
   }
   if(!post(req)||url.search)return response(400,{status:'rejected'});
   if(action==='bootstrap'){
    const clear=cookie(BOOT,'',0),data=object(open(settings.key,BOOT,readCookie(req,BOOT)));
    // Server adapters may represent an empty POST as a zero-byte stream, not null.
    // Read strictly zero bytes, with the existing bounded reader and deadline.
    try{await boundedText(req,0);}catch{return response(400,{status:'rejected'},[clear]);}
    if(!data||typeof data.exp!=='number'||data.exp<=clock()||data.exp>clock()+30000)return response(401,{status:'unavailable'},[clear]);
    const g=grant(data.grant,clock());return g?response(200,g,[clear]):response(401,{status:'unavailable'},[clear]);
   }
   const size=req.headers.get('content-length');if(size&&(!/^\d+$/.test(size)||Number(size)>1024))return response(400,{status:'rejected'});
   const body=await boundedText(req,1024),v=object(JSON.parse(body));if(!v||Object.keys(v).join(',')!=='lease'||!opaque(v.lease))return response(400,{status:'rejected'});
   const result=await wire(settings.bff,'revoke',{lease:v.lease},fetcher);return response(result.status===204?200:503,{status:result.status===204?'revoked':'unavailable'});
  }catch{return response(503,{status:'unavailable'},[cookie(TX,'',0),cookie(BOOT,'',0)]);}
 };
}
