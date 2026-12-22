# SuperApp session boundary —02-004

The installed default adapter is unavailable. There is no window message listener, native bridge, OAuth/OIDC SDK, exchange endpoint, host signing configuration or production login enabled by this task. The current UI/provider is unchanged; connectSuperApp is a core integration entry point for a future trusted binding and tests. D-012 and production readiness11-004 stay open.

## Internal contract

src/integrations/superapp/session-adapter.ts defines available, acquire(signal) and onRevoked(listener). acquire returns a CustomerSessionLease only AFTER a trusted host binding exchanges its short-lived host grant through a Backend that validates the real host. The lease reuses the existing internal YMo bearer/expiry/identity shape and requires revoke(signal). It is not a proposed host wire payload and does not choose host transport, raw grant fields, issuer/audience/nonce, OAuth protocol or native embedding technology. No raw host token becomes an authenticated YMo session directly.

The session store calls GET /api/customer/identity using the candidate YMo credential. Only exact matching validated issuer+subject can become active. Tokens remain in memory, outside the public snapshot. Internal YMo lease TTL must be positive and at most15 minutes in this baseline; host wire lifetime remains undecided. Backend CustomerBearer remains the authentication authority and Driver/Admin auth stays separate.

connectSuperApp() without a real adapter returns false, performs no network call and preserves an existing DEV session. An available adapter can replace the current session only after the old lease revocation and reset. Candidate grants are bounded/cancellable, stale or rejected leases get release attempts, and duplicate connect attempts are suppressed. Revocation clears local access, aborts requests and cache, and attempts idempotent Backend lease revocation. Connection identity is distinct from request epoch so revocation still applies after REST resume; old callbacks cannot revoke a replacement connection.

Host logout uses that lease's revoke hook; it never assumes the DEV logout endpoint can revoke a future host session. Real binding implementation must provide a Backend revocation mechanism, authenticated host transport/origin checks as applicable, authoritative one-time exchange/replay handling, scoped Customer mapping and production validation before becoming available. The stub does not implement or prove those production behaviors.

## Verification

node --test tests/superapp-adapter.test.cjs tests/session.test.cjs covers15 host cases plus15 existing session cases: unavailable defaults, real identity gate via doubles, release ownership, invalid/expired leases, callback/acquire/logout races, resume/revoke, timeout, duplicate connect and safe errors. Broader API/design/SSR checks are run on isolated published-source snapshots because a separate window is editing UI. Keep edits separate from docs/SESSION.md, existing browser tests, UI/routes/assets and package.json while the UI window is active.

BE dev4a06966 has reused CustomerBearer/identity policy unchanged. Build and71 isolated Customer/DEV checks passed. Live Render boundary tests reject a synthetic host fixture through actual CustomerBearer and leave Guest; no real Customer account/session or trip is mutated. This is a contract stub with integration doubles, not real host UAT.

Final verification parent: published UI/booking0dbca52. Isolated typecheck/lint,59 core/API/design tests plus9 current SSR tests PASS (68 targeted FE tests); Web and native export evidence is recorded in the workspace task report. The earlier UI7622243 snapshot also passed; cache is isolated per verification root to avoid cross-snapshot Router context reuse.
