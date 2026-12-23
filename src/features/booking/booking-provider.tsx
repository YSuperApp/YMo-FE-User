import { createContext, useContext, useEffect, useState, useSyncExternalStore, type PropsWithChildren } from 'react';
import { createBookingStore } from './booking-draft-storage';

const BookingContext = createContext<ReturnType<typeof createBookingStore> | null>(null);

/** Preserve a short-lived draft in this browser tab; never put addresses in page URLs or logs. */
export function BookingProvider({ children }: PropsWithChildren) {
  const [store] = useState(() => createBookingStore());
  useEffect(() => { store.restore(); }, [store]);
  return <BookingContext value={store}>{children}</BookingContext>;
}
export function useBooking() {
  const store = useContext(BookingContext);
  if (!store) throw new Error('BookingProvider is required');
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  return {...state, setDraft:store.setDraft};
}
