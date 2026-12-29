import { validateJourney, VehicleOptions, type JourneyDraft } from './booking-model.ts';
import { selectionMatches, type PlaceSelection } from '../places/places-model.ts';

type DraftStorage = {getItem:(key:string) => string | null; setItem:(key:string,value:string) => void; removeItem:(key:string) => void};
const key = 'ymo.booking-draft.v1';
const lifetimeMs = 30 * 60 * 1000;

function decodeDraft(value: unknown): JourneyDraft | null {
  if (!value || typeof value !== 'object') return null;
  const draft = value as Partial<JourneyDraft>;
  if (draft.isExample !== false || typeof draft.pickup !== 'string' || typeof draft.destination !== 'string' ||
    !VehicleOptions.some(v => v.id === draft.vehicleId)) return null;
  const place = (label:string, value?:PlaceSelection): PlaceSelection | undefined => {
    if (!selectionMatches(label, value) || !['search','gps','map'].includes(value.source) ||
      !(value.placeId === null || typeof value.placeId === 'string' && value.placeId.length <= 512) ||
      !(value.address === null || typeof value.address === 'string' && value.address.length <= 1000)) return undefined;
    return {latitude:value.latitude, longitude:value.longitude, label:value.label, placeId:value.placeId, address:value.address, source:value.source};
  };
  const pickupPlace = place(draft.pickup, draft.pickupPlace), destinationPlace = place(draft.destination, draft.destinationPlace);
  if (validateJourney(draft.pickup, draft.destination, pickupPlace, destinationPlace)) return null;
  return {pickup:draft.pickup, destination:draft.destination, vehicleId:draft.vehicleId!, isExample:false,
    pickupPlace, destinationPlace,
    ...(typeof draft.scheduledPickupAt==='string'&&Number.isFinite(Date.parse(draft.scheduledPickupAt))?{scheduledPickupAt:draft.scheduledPickupAt}:{})};
}

/** Tab-scoped only; unavailable storage falls back to the in-memory booking. */
export function browserBookingStorage(): DraftStorage | undefined {
  try { return typeof window === 'undefined' ? undefined : window.sessionStorage; } catch { return undefined; }
}
export function readBookingDraft(storage?: DraftStorage, now = Date.now()): JourneyDraft | null {
  try {
    const raw = storage?.getItem(key);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    const draft = saved?.version === 1 && typeof saved.savedAt === 'number' && saved.savedAt <= now &&
      now - saved.savedAt < lifetimeMs ? decodeDraft(saved.draft) : null;
    if (!draft) storage?.removeItem(key);
    return draft;
  } catch { try { storage?.removeItem(key); } catch {} return null; }
}
export function writeBookingDraft(storage: DraftStorage | undefined, draft: JourneyDraft | null, now = Date.now()): void {
  try {
    const safe = decodeDraft(draft);
    if (!safe) storage?.removeItem(key);
    else storage?.setItem(key, JSON.stringify({version:1, savedAt:now, draft:safe}));
  } catch { /* Browser privacy/quota settings must not block in-memory booking. */ }
}

export function createBookingStore(storage = browserBookingStorage, now = Date.now) {
  let state: {draft:JourneyDraft | null; hydrated:boolean; privateOwner?:string} = {draft:null, hydrated:false};
  const serverState = state;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach(listener => listener());
  return {
    subscribe(listener:() => void) { listeners.add(listener); return () => {listeners.delete(listener);}; },
    getSnapshot:() => state,
    getServerSnapshot:() => serverState,
    restore() {
      if (state.hydrated) return;
      state = {...state,draft:state.draft ?? readBookingDraft(storage(), now()), hydrated:true}; notify();
    },
    setDraft(update:JourneyDraft | null | ((current:JourneyDraft | null) => JourneyDraft | null)) {
      const draft = typeof update === 'function' ? update(state.draft) : update;
      state = draft ? {...state, draft} : {draft:null,hydrated:state.hydrated};
      writeBookingDraft(storage(), state.privateOwner ? null : draft, now()); notify();
    },
    setPrivateDraft(draft:JourneyDraft, owner:string) {
      state={draft,hydrated:true,privateOwner:owner};
      writeBookingDraft(storage(),null,now());notify();
    },
    clearPrivateDraft(owner:string|null) {
      if(state.privateOwner&&state.privateOwner!==owner){
        state={draft:null,hydrated:true};notify();
      }
    },
  };
}
