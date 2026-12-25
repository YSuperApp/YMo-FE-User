export type WebMapMode = 'embed' | 'sdk' | 'auto';
export type MapPresentation = 'sdk' | 'embed';

type Config = { mode?: string; interactiveKey?: string; embedKey?: string; legacyKey?: string };

/** Separate keys by capability. The legacy key keeps existing deployments working.
 * An explicitly configured SDK key is never passed to the Embed API. */
export function resolveWebMapConfig(input: Config) {
  const key = (value?: string) => value?.trim() || undefined;
  const mode: WebMapMode = input.mode === 'sdk' || input.mode === 'auto' ? input.mode : 'embed';
  return { mode, interactiveKey:key(input.interactiveKey) ?? key(input.legacyKey),
    embedKey:key(input.embedKey) ?? key(input.legacyKey) };
}

/** Point selection must never silently fall back to a read-only iframe. */
export function webMapPresentation(mode: WebMapMode, selectionMode: boolean, sdkFailed: boolean): MapPresentation {
  if (selectionMode || mode === 'sdk') return 'sdk';
  return mode === 'auto' && !sdkFailed ? 'sdk' : 'embed';
}
