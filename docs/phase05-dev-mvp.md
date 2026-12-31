# Phase 05 candidate — YMo customer web DEV

Scope: YS-05-003 plus regression preparation for YS-05-001/002/004/005. No migration, runtime configuration, secrets, standalone production or Driver/Admin edits. Do not merge candidate until G4 actually passes.

## Ownership and compatibility

- An active D-012 SuperApp session uses host profile at exact DEV YSuperApp /profile; no credential/subject/query is forwarded. Local YMo display-name editor remains only for the existing active DEV fixture. Unknown/non-active modes never get an editable profile.
- Exact YMo web origin required; native/preview/unknown origins see non-clickable host guidance. Native integration is deferred.
- One existing History tab (Chuyến đi). Legacy /wallet presents a safe internal history fallback, not a visible extra tab or a payment page. Cash booking and driver/admin unchanged.
- Customer trip detail/cancel/rating paths reject malformed IDs before transport; detail/cancel reject decoded responses for another GUID. This is defense-in-depth, not a substitute for owner checks on YMo BE. No server/API authorization changes.
- Candidate CI uses read-only PR jobs with synthetic fixtures, never contacts hosted DEV or consumes recovery quota.

## G5 acceptance, only after G4 PASS and candidate DEV deployment

1. Verify exact merged DEV SHAs, host/mini-app flags, and that no Production/Driver/Admin changes were made.
2. Use only the already-approved synthetic YSuper account(s) and verified paired DEV test driver. Confirm dispatch/booking test data isolated from real drivers/riders; do not create actual rides, collect payment, or make an external delivery. If no approved isolated driver or fixture available, stop YS-05-001 and record blocker.
3. At host: login, open YMo via SSO (no password re-entry). Verify exact canonical identity and host-owned profile; history guest fallback and no extra wallet tab. Browser must not carry bearer, code, subject, or private addresses in URL or logs.
4. With safe test fixture: quote → confirm booking (cash) → approved test driver/status transitions → tracking → completion → history/receipt. Record only redacted evidence, statuses, exact SHAs and run IDs. Do not claim completion from unit tests, mocked API or an incomplete ride.
5. Verify isolation using the two approved synthetic accounts: each can see only own history/trips, request IDs from other owner rejected, logout/expiry/revoke blocks private data; error/outage/retry/replay fail closed. No real person or private credential included in evidence. Retain normal recovery limit; use existing UAT session/proof flow, do not reset counters.
6. Reconcile YMo Phase 11 / D-012 and residual risks; confirm CI regression, public routes, rollback flags and operator Go/No-Go. Mark G5 PASS only on actual required evidence and any required owner acceptance; report partial otherwise.
