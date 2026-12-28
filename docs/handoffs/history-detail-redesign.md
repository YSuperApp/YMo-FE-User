# Customer trip detail redesign

## Implementation
- `history-trip-detail.tsx` composes a blue banner, two desktop panels (1024px+) and stacked mobile cards. Mobile detail hides shared navigation; back, route change and owner/session unmount restore it through `NavigationChromeProvider`. Both platform versions of `AppTabs` own this provider above their consuming inner component and routed screens; the root layout no longer supplies it. This prevents an unwrapped navigator from throwing during layout refresh/remount.
- Feature-local banner, section, rating and presentation components use existing YMo artwork/icons. Full addresses wrap without horizontal overflow. List filters and collapsed days remain in the history container when closing detail.
- Completed: route, estimated duration, authoritative completion timestamp, payment, receipt driver, actual rating and completion notice. Cancelled: actor/time plus explicit unavailable reason, independent payment status and support. Unmatched remains supported.
- The receipt button and receipt dialog have been removed from trip detail at the user's request. Rating uses existing authenticated submission and retains the saved summary when closing/reopening. Support opens the existing trip-bound form. Rebook copies only valid prior stops/vehicle into the private draft and fetches fresh quotes.

## Data boundaries
No schema/configuration change. No fabricated discount, driver photo/phone, cancellation reason, rating or refund. Unknown completion/driver data remains unavailable. The avatar follow-up adds optional `hasAvatar` metadata and authenticated `GET /api/customer/trips/{id}/driver-avatar`; it reads only the assigned/completed driver's profile photo for the owner of that quote-bound trip. Private storage keys stay server-side. `HistoryDriverAvatar` loads the photo on demand without disk caching and falls back to initials when absent or broken. Requires deployment of the backend avatar change. Driver contact and cancellation reason remain unavailable through the customer contract.

## Verification
- TypeScript and ESLint checks.
- `node tests/navigation-chrome.test.cjs`: web/native navigators mount with their own provider, routed descendants share it, and consumers outside a provider still fail explicitly. The two navigator cases reproduced `NavigationChromeProvider is required` before the ownership fix and pass afterward.
- 10 history tests and 13 trip contract/rating/receipt tests: `node --experimental-strip-types tests/history.test.cjs` and `node --experimental-strip-types tests/trips.test.cjs`.
- `tests/history-detail-browser.cjs`: synthetic completed/cancelled/unmatched/missing-data/rating cases at 320, 390, 768, 1024 and 1440px; column geometry, no overflow, navigation restoration, absence of the receipt button, support dialog, single rating submission and fresh-price rebooking. All API traffic intercepted; no real booking writes.
- `tests/history-ui-browser.cjs`: list filtering, calendar, collapse, pagination, stale requests, retry and detail/back regression.
- Ignored screenshots: `.expo/history-detail/`. Browser tests use the existing ignored Playwright installation via `YMO_PLAYWRIGHT_MODULE`; default Expo origin is localhost:8090.

Native Android/iOS device execution and live backend/provider calls were not performed for this UI change.
