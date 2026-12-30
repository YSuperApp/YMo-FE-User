export type CustomerIdentity = Readonly<{ issuer: string; subject: string }>;
export type DevGrant = { accessToken: string; tokenType: 'Bearer'; expiresAt: string; identity: CustomerIdentity };
const record = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error();
  return value as Record<string, unknown>;
};
export function decodeIdentity(value: unknown): CustomerIdentity {
  const data = record(value);
  for (const [field, max] of [['issuer', 2048], ['subject', 128]] as const) {
    const text = data[field];
    if (typeof text !== 'string' || !text.trim() || text !== text.trim() || text.length > max || /[\u0000-\u001f\u007f]/.test(text)) throw Error();
  }
  return Object.freeze({ issuer: data.issuer as string, subject: data.subject as string });
}
export function decodeGrant(value: unknown): DevGrant {
  const data = record(value);
  if (data.tokenType !== 'Bearer' || typeof data.accessToken !== 'string' || data.accessToken.length > 8192 ||
      !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(data.accessToken) ||
      typeof data.expiresAt !== 'string' || !Number.isFinite(Date.parse(data.expiresAt))) throw Error();
  return { accessToken: data.accessToken, tokenType: 'Bearer', expiresAt: data.expiresAt, identity: decodeIdentity(data.identity) };
}
export const sameIdentity = (a: CustomerIdentity, b: CustomerIdentity) => a.issuer === b.issuer && a.subject === b.subject;

/** DEV D-012: host-derived YMo opaque lease; distinct from legacy DEV JWT.
 * Shape checks do not authenticate a lease. YMo-BE REST identity gate is still mandatory.
 */
export const YSUPER_DEV_ISSUER = 'https://ysuper-be-dev.onrender.com/';
export const YMO_LEASE_MAX_MS = 300_000;
export function decodeSuperAppGrant(value: unknown, now = Date.now()): DevGrant {
  const data = record(value);
  const identity = decodeIdentity(data.identity);
  const expiresAt = data.expiresAt;
  const end = typeof expiresAt === 'string' ? Date.parse(expiresAt) : NaN;
  if (data.tokenType !== 'Bearer' || typeof data.accessToken !== 'string' ||
      !/^[A-Za-z0-9_-]{43}$/.test(data.accessToken) ||
      typeof expiresAt !== 'string' || !Number.isFinite(end) || !Number.isFinite(now) ||
      end <= now || end - now > YMO_LEASE_MAX_MS ||
      identity.issuer !== YSUPER_DEV_ISSUER ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(identity.subject) ||
      identity.subject === '00000000-0000-0000-0000-000000000000') throw Error();
  return { accessToken: data.accessToken, tokenType: 'Bearer', expiresAt, identity };
}
