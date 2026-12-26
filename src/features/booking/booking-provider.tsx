import { createContext, useContext, useEffect, useState, useSyncExternalStore, type PropsWithChildren } from 'react';
import { useSession } from '../session/session-provider';
import { createBookingStore } from './booking-draft-storage';

const BookingContext = createContext<ReturnType<typeof createBookingStore> | null>(null);

/** Preserve a short-lived draft in this browser tab; never put addresses in page URLs or logs. */
export function BookingProvider({ children }: PropsWithChildren) {
  const [store] = useState(() => createBookingStore());
  const {state}=useSession();
  const owner=state.status==='active'?JSON.stringify([state.identity,state.expiresAt]):null;
  useEffect(() => { store.restore(); }, [store]);
  useEffect(()=>store.clearPrivateDraft(owner),[store,owner]);
  return <BookingContext value={store}>{children}</BookingContext>;
}
export function useBooking() {
  const store = useContext(BookingContext);
  if (!store) throw new Error('BookingProvider is required');
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  const {state:session}=useSession();
  const owner=session.status==='active'?JSON.stringify([session.identity,session.expiresAt]):null;
  const hidden=!!state.privateOwner&&state.privateOwner!==owner;
  useEffect(()=>store.clearPrivateDraft(owner),[store,owner]);
  return {hydrated:state.hydrated,privateDraft:!!state.privateOwner,draft:hidden?null:state.draft,
    setDraft:(update:Parameters<typeof store.setDraft>[0])=>{store.clearPrivateDraft(owner);store.setDraft(update);},
    setPrivateDraft:(draft:Parameters<typeof store.setPrivateDraft>[0])=>{if(owner)store.setPrivateDraft(draft,owner);}};

}
