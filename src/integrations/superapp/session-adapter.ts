import type { DevGrant } from '../../features/session/contracts.ts';

/** Internal YMo lease AFTER trusted host grant exchange on BE. Not a host wire/bridge payload. */
export type CustomerSessionLease = Readonly<DevGrant & { revoke: (signal: AbortSignal) => Promise<void> }>;
export interface SuperAppSessionAdapter {
  readonly available: boolean;
  /** Exchange is one-shot, honors cancellation; caller still verifies identity through YMo REST. */
  acquire(signal: AbortSignal): Promise<CustomerSessionLease>;
  /** Subscription belongs to this connection only. Notification can only reduce local privileges. */
  onRevoked(listener: () => void): () => void;
}
/** No real host transport/exchange is registered until D-012 is agreed. */
export const unavailableSuperAppAdapter: SuperAppSessionAdapter = Object.freeze({
  available: false,
  acquire: async () => { throw new Error('SuperApp integration is unavailable.'); },
  onRevoked: () => () => {},
});
