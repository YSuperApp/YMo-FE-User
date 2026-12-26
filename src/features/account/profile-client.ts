import type { ApiClient } from '../../services/api/client.ts';
export type CustomerProfile = Readonly<{displayName: string | null}>;
export const NAME_LIMIT = 80;
export function normalizeDisplayName(value: string | null): string | null {
  if (value === null) return null;
  const name = value.replace(/^ +| +$/g, '');
  // Match the server's BMP/UTF-16 character limit and prevent invisible/control characters.
  if (value.length > NAME_LIMIT || !name || /[\uD800-\uDFFF]/.test(name) ||
      /[^\p{L}\p{M}\p{Nd} .’'\-]/u.test(name) || !/[\p{L}\p{Nd}]/u.test(name)) throw new Error('INVALID_DISPLAY_NAME');
  return name;
}
export function decodeProfile(value: unknown): CustomerProfile {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !('displayName' in value) ||
      Object.keys(value).length !== 1) throw new Error('INVALID_PROFILE');
  const name = value.displayName;
  if (name !== null && (typeof name !== 'string' || normalizeDisplayName(name) !== name)) throw new Error('INVALID_PROFILE');
  return { displayName: name };
}
export function createProfileClient(request: ApiClient['request']) {
  return {
    read: (signal?: AbortSignal) => request('/api/customer/profile', { signal, decode: decodeProfile }),
    update: (value: string | null, signal?: AbortSignal) => {
      const displayName = normalizeDisplayName(value);
      return request('/api/customer/profile', { method: 'PUT', body: { displayName }, signal, decode: value => {
        const profile = decodeProfile(value);
        if (profile.displayName !== displayName) throw new Error('INVALID_PROFILE');
        return profile;
      }});
    },
  };
}
