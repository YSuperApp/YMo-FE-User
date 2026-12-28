import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions, type ScrollViewProps, type ViewProps } from 'react-native';

type Entry = {
  id: string;
  anchor: RefObject<ComponentRef<typeof View> | null>;
  render: (maxHeight: number) => ReactNode;
};
type Position = { id: string; left: number; top: number; width: number; maxHeight: number };
type OverlayApi = { claim: (id: string) => void; show: (entry: Entry) => void; hide: (id: string) => void; refresh: () => void };
const Context = createContext<OverlayApi | null>(null);

export function useAnchoredOverlay() {
  const api = useContext(Context);
  if (!api) throw new Error('Place search must be inside an AnchoredOverlayHost');
  return api;
}

// Render outside the field and the ScrollView so native hit testing and web stacking
// allow list items to overlap other controls without changing their layout.
export function AnchoredOverlayHost({ children, style, ...props }: ViewProps) {
  const hostRef = useRef<ComponentRef<typeof View>>(null);
  const current = useRef<Entry | null>(null);
  const owner = useRef<string | null>(null);
  const measurement = useRef(0);
  const [entry, setEntry] = useState<Entry | null>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const { width, height } = useWindowDimensions();

  const refresh = useCallback(() => {
    const active = current.current;
    const anchor = active?.anchor.current;
    if (!active || !anchor || !hostRef.current) return;
    const revision = ++measurement.current;
    hostRef.current.measureInWindow((hx, hy, hw, hh) => {
      anchor.measureInWindow((ax, ay, aw, ah) => {
        if (revision !== measurement.current || current.current?.id !== active.id) return;
        const left = Math.max(0, ax - hx);
        const top = ay - hy + ah + 6;
        const available = hh - top - 6;
        // If the field has scrolled fully out of the viewport, don't leave a floating orphan.
        if (aw <= 0 || ah <= 0 || ax + aw <= hx || ay + ah <= hy || top >= hh || available < 32) {
          setPosition(null);
          return;
        }
        const next = { id: active.id, left, top, width: Math.min(aw, hw - left), maxHeight: Math.min(266, available) };
        setPosition(previous => previous && Object.keys(next).every(key => previous[key as keyof Position] === next[key as keyof Position]) ? previous : next);
      });
    });
  }, []);

  const hide = useCallback((id: string) => {
    if (current.current?.id !== id) return;
    current.current = null;
    measurement.current++;
    setEntry(null);
    setPosition(null);
  }, []);
  const claim = useCallback((id: string) => {
    owner.current = id;
    if (current.current && current.current.id !== id) hide(current.current.id);
  }, [hide]);
  const show = useCallback((next: Entry) => {
    if (owner.current !== next.id) return;
    if (current.current?.id !== next.id) setPosition(null);
    current.current = next;
    setEntry(next);
    refresh();
  }, [refresh]);

  useLayoutEffect(() => { refresh(); }, [width, height, refresh]);
  const api = useMemo(() => ({ claim, show, hide, refresh }), [claim, show, hide, refresh]);

  return <Context.Provider value={api}>
    <View {...props} ref={hostRef} collapsable={false} style={[styles.host, style]} onLayout={refresh}>
      {children}
      {entry && position?.id === entry.id && <View pointerEvents="box-none" style={styles.layer}>
        <View style={{ position: 'absolute', left: position.left, top: position.top, width: position.width, maxHeight: position.maxHeight }}>
          {entry.render(position.maxHeight)}
        </View>
      </View>}
    </View>
  </Context.Provider>;
}

export function AnchoredOverlayScrollView({ onScroll, ...props }: ScrollViewProps) {
  const overlay = useAnchoredOverlay();
  return <ScrollView {...props} showsVerticalScrollIndicator={false} onScroll={event => { overlay.refresh(); onScroll?.(event); }} scrollEventThrottle={16} />;
}
const styles = StyleSheet.create({
  host: { flex: 1, alignSelf: 'stretch', position: 'relative' },
  layer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 50 },
});
