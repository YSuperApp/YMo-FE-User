import { useEffect, useState } from 'react';
import { createAppApiClient } from '@/services/api';
import { createPlacesClient } from '@/features/places/places-client';
import type { PlaceSelection } from '@/features/places/places-model';

/** Resolve a display-only street label for GPS. Do not replace the selected coordinate,
 * affect the route/quote identity, or silently treat a nearby place as a confirmed stop. */
export function useGpsAddress(place: PlaceSelection | undefined, ready: boolean) {
  const gps = place?.source === 'gps' ? place : undefined;
  const existing = gps?.address?.trim() || null;
  const key = gps && !existing ? JSON.stringify({latitude:gps.latitude, longitude:gps.longitude}) : null;
  const [client] = useState(() => createPlacesClient(createAppApiClient));
  const [resolved, setResolved] = useState<{key:string; address:string|null}|null>(null);
  const done = resolved?.key === key;
  useEffect(() => {
    if (!key || !ready || done) return;
    const controller = new AbortController();
    let active = true;
    const finish = (address:string|null) => { if(active)setResolved({key,address}); };
    // Wait for both fare requests to settle before using another shared provider request.
    void Promise.resolve().then(() => client.reverse(JSON.parse(key), controller.signal)).then(
      location => finish(location?.address?.trim() || null),
      () => finish(null),
    );
    return () => { active=false; controller.abort(); };
  }, [key, ready, done, client]);
  return { address:existing || (done ? resolved?.address ?? null : null), resolving:!!key && ready && !done };
}
