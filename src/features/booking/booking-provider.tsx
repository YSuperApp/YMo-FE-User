import { createContext, useContext, useState, type Dispatch, type PropsWithChildren, type SetStateAction } from 'react';
import type { JourneyDraft } from './booking-model';

const BookingContext = createContext<{
  draft: JourneyDraft | null; setDraft: Dispatch<SetStateAction<JourneyDraft | null>>;
} | null>(null);

/** Addresses stay in memory; never put them in URLs, logs or browser storage. */
export function BookingProvider({ children }: PropsWithChildren) {
  const [draft, setDraft] = useState<JourneyDraft | null>(null);
  return <BookingContext value={{ draft, setDraft }}>{children}</BookingContext>;
}
export function useBooking() {
  const context = useContext(BookingContext);
  if (!context) throw new Error('BookingProvider is required');
  return context;
}
