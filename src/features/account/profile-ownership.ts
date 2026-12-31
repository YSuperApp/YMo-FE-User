/** The host owns identity/profile for D-012 sessions; YMo's local editor is only for the legacy DEV fixture. */
type Session = Readonly<{ status: string; mode?: string }>;
export const DEV_YMO_WEB_ORIGIN = 'https://ymo-fe-user.vercel.app';
const DEV_HOST_PROFILE = 'https://ysuper-fe-dev.vercel.app/profile';

export type ProfileOwnership =
  | Readonly<{ kind: 'none' }>
  | Readonly<{ kind: 'local-dev' }>
  | Readonly<{ kind: 'host'; href: string | null }>;

export function profileOwnership(session: Session, webOrigin: string | null): ProfileOwnership {
  if (session.status !== 'active') return { kind: 'none' };
  if (session.mode === 'superapp') {
    return { kind: 'host', href: webOrigin === DEV_YMO_WEB_ORIGIN ? DEV_HOST_PROFILE : null };
  }
  if (session.mode === 'dev') return { kind: 'local-dev' };
  // Unknown session modes must never fall back to the local account editor.
  return { kind: 'none' };
}
