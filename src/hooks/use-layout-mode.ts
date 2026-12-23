import { useSyncExternalStore } from 'react';
import { Dimensions } from 'react-native';
import { Breakpoint } from '@/constants/theme';

function subscribe(listener: () => void) {
  const subscription = Dimensions.addEventListener('change', listener);
  return () => subscription.remove();
}
const getWidth = () => Dimensions.get('window').width;
const getServerWidth = () => 0;

export function useLayoutMode() {
  // A stable server snapshot keeps SSR and the first browser render identical.
  const width = useSyncExternalStore(subscribe, getWidth, getServerWidth);
  return { wide: width >= Breakpoint.desktop, compact: width < Breakpoint.tablet };
}
