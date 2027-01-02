import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type PropsWithChildren } from 'react';
import { router } from 'expo-router';
import { webD012Adapter } from '../../integrations/superapp/web-adapter';
import { AppRoutes } from '../../navigation/routes';
import { AppState, Platform } from 'react-native';
import { createSessionStore, type SessionStore } from './session-store';
type LogoutCleanup=()=>Promise<void>;
const SessionContext = createContext<{store:SessionStore;cleanups:Set<LogoutCleanup>} | null>(null);
export function SessionProvider({ children }: PropsWithChildren) {
  const [store] = useState(() => createSessionStore({ baseUrl: process.env.EXPO_PUBLIC_API_BASE_URL,
    allowLocalHttp: process.env.NODE_ENV !== 'production' }));
  const [cleanups]=useState(()=>new Set<LogoutCleanup>());
  useEffect(() => {
    if(Platform.OS==='web'){
      const adapter=webD012Adapter(()=>router.replace(AppRoutes.home.href));
      if(adapter.available)void store.connectSuperApp(adapter);
    }
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') void store.restore(); });
    return () => { subscription.remove(); store.dispose(); };
  }, [store]);
  return <SessionContext.Provider value={{store,cleanups}}>{children}</SessionContext.Provider>;
}
export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error('SessionProvider is required.');
  const {store,cleanups}=context;
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  const registerLogoutCleanup=useCallback((cleanup:LogoutCleanup)=>{cleanups.add(cleanup);return ()=>{cleanups.delete(cleanup);};},[cleanups]);
  const logout=useCallback(async()=>{await Promise.allSettled([...cleanups].map(cleanup=>cleanup()));await store.logout();},[cleanups,store]);
  return { state, login: store.login, logout, request: store.request, startTripFeed: store.startTripFeed,registerLogoutCleanup };
}
