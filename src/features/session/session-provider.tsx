import { createContext, useContext, useEffect, useState, useSyncExternalStore, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';
import { createSessionStore, type SessionStore } from './session-store';
const SessionContext = createContext<SessionStore | null>(null);
export function SessionProvider({ children }: PropsWithChildren) {
  const [store] = useState(() => createSessionStore({ baseUrl: process.env.EXPO_PUBLIC_API_BASE_URL,
    allowLocalHttp: process.env.NODE_ENV !== 'production' }));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') void store.restore(); });
    return () => { subscription.remove(); store.dispose(); };
  }, [store]);
  return <SessionContext.Provider value={store}>{children}</SessionContext.Provider>;
}
export function useSession() {
  const store = useContext(SessionContext);
  if (!store) throw new Error('SessionProvider is required.');
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  return { state, login: store.login, logout: store.logout, request: store.request, startTripFeed: store.startTripFeed };
}
