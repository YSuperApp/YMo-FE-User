// This public-tile experiment is deliberately confined to the User DEV host/API.
const devApiOrigin='https://ymo-be-devt.onrender.com';
const devHosts=new Set(['ymo-fe-user.vercel.app','localhost','127.0.0.1']);
export function rawDriverMapAllowed(apiBase:string|undefined,hostname:string,mode:string|undefined,googleMode:string|undefined):boolean {
  if(mode==='off'||googleMode==='sdk'||!devHosts.has(hostname))return false;
  try{return new URL(apiBase??'').origin===devApiOrigin;}catch{return false;}
}
