import {createContext,useContext,useEffect,useMemo,useState,type PropsWithChildren} from 'react';
const Context=createContext<{detail:boolean;setDetail:(active:boolean)=>void}|null>(null);
export function NavigationChromeProvider({children}:PropsWithChildren){
  const [detail,setDetail]=useState(false);
  const value=useMemo(()=>({detail,setDetail}),[detail]);
  return <Context value={value}>{children}</Context>;
}
export function useNavigationChrome(){
  const value=useContext(Context);if(!value)throw new Error('NavigationChromeProvider is required');return value;
}
export function useDetailChrome(active:boolean){
  const {setDetail}=useNavigationChrome();
  useEffect(()=>{setDetail(active);return()=>setDetail(false);},[active,setDetail]);
}
