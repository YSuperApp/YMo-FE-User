import {useEffect,useMemo,useSyncExternalStore} from 'react';
import {randomUUID} from 'expo-crypto';
import {useSession} from '../session/session-provider';
import {createCustomerServiceRequestClient} from './customer-service-request-client';
import {createRequestSubmission} from './service-request-submission';

export function useCustomerServiceRequest(){
 const {request,state}=useSession();
 const owner=state.status==='active'?JSON.stringify(state.identity):state.status;
 const store=useMemo(()=>({owner,...createRequestSubmission({client:createCustomerServiceRequestClient(request),uuid:randomUUID})}),[request,owner]);
 useEffect(()=>{store.activate();return()=>store.dispose();},[store]);
 const snapshot=useSyncExternalStore(store.subscribe,store.getSnapshot,store.getSnapshot);
 return {...snapshot,submit:store.submit};
}
