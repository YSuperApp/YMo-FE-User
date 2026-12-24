import { useEffect, useState } from 'react';
import type { PlacesClient } from './places-client';
import type { PlaceSuggestion } from './places-model';
export function usePlaceSearch(client: PlacesClient, query: string, sessionToken: string, active: boolean) {
  const [result, setResult] = useState<{ query: string; sessionToken: string; status: 'loading' | 'ready' | 'error'; items: PlaceSuggestion[] }>({ query: '', sessionToken: '', status: 'ready', items: [] });
  const text = query.trim();
  useEffect(() => {
    if (!active || text.length < 2 || text.length > 200) return;
    let current = true; const controller = new AbortController();
    const timer = setTimeout(() => {
      setResult({ query: text, sessionToken, status: 'loading', items: [] });
      void client.search(text, sessionToken, controller.signal).then(items => {
        if (current) setResult({ query: text, sessionToken, status: 'ready', items });
      }).catch(() => { if (current && !controller.signal.aborted) setResult({ query: text, sessionToken, status: 'error', items: [] }); });
    }, 300);
    return () => { current = false; clearTimeout(timer); controller.abort(); };
  }, [active, client, sessionToken, text]);
  const visible = active && text.length >= 2 && result.query === text && result.sessionToken === sessionToken;
  return { suggestions: visible ? result.items : [], status: visible ? result.status : active && text.length >= 2 && text.length <= 200 ? 'loading' as const : 'idle' as const };
}
