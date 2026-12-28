import {createContext,useContext,useEffect,useState,useSyncExternalStore,type PropsWithChildren} from 'react';
import {createPickupFlowStore} from './pickup-flow-store';
const Context=createContext<ReturnType<typeof createPickupFlowStore>|null>(null);
export function PickupFlowProvider({children}:PropsWithChildren){
  const [store]=useState(()=>createPickupFlowStore());
  useEffect(()=>store.restore(),[store]);
  return <Context value={store}>{children}</Context>;
}
export function usePickupFlow(){
  const store=useContext(Context);if(!store)throw Error('PickupFlowProvider is required');
  const state=useSyncExternalStore(store.subscribe,store.getSnapshot,store.getServerSnapshot);
  return {...state,start:store.start,setPickup:store.setPickup,clear:store.clear};
}
