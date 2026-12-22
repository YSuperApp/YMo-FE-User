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
