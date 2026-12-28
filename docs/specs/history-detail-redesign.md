# Customer trip detail redesign

## Objective and reference
Match the user's completed/cancelled desktop and mobile mockups: blue trip-detail banner, trip identity/status, route and trip facts, payment, completed-driver/rating information or cancellation facts, and working rebook/receipt/support actions. Reference images supplied by the user are authoritative; reuse existing YMo banner artwork and local icons.

## Success criteria
- Desktop uses two balanced white panels in a blue-tinted page; mobile stacks readable sections with a compact blue heading, no desktop artwork, and full-width actions.
- Mobile detail hides the app's shared header/tab bar and restores them on back/logout/route change. Desktop retains shared navigation. Preserve list filters/collapse when returning.
- Completed/cancelled/unmatched and payment states use authoritative data independently. Do not infer refunded/paid from cancellation or elapsed driving time from booking timestamps.
- Actual driver identity/vehicle and existing rating are shown when present. No invented discount, driver photo, phone, reason, completion timestamp, or five-star review.
- Receipt action opens the existing informational fare receipt (not a tax invoice). Rating uses existing authenticated submission/validation and updates the compact summary. Support opens the existing trip-bound support flow. Rebook uses the existing private draft/new-quote guard.

## Contract / boundaries
Frontend-only; no backend or schema change, provider calls, package additions, .env changes, automatic rating/support submissions, or deployment. Missing optional data stays absent or clearly unavailable. Cancelled fares remain estimates. Existing receipt/rating components retain default behavior outside this screen.

## Ordered plan
1. Test payment/status/optional-data view rules; add navigation-chrome state and detail banner.
2. Build shared responsive section/row primitives, route/trip/payment/cancellation panels.
3. Add compact driver/rating summary plus real receipt/rating/support dialogs and actions.
4. Verify typecheck/lint, model tests, synthetic completed/cancelled/unmatched mobile/desktop cases, modal actions, back and fresh-quote rebooking; update handoff.

## Structure / conventions / checks
Feature-local TypeScript components in src/features/history; shared chrome state in src/navigation; existing Expo 58, React Native, hooks and design assets. Tests in tests/history.test.cjs and browser fixtures. Example: `<HistoryTripDetail detail={detail} onBack={close} onRebook={setPrivateDraft} />`.

`npm run typecheck`
`node node_modules/eslint/bin/eslint.js src/features/history src/navigation src/components/app-tabs* src/features/trips/trip-rating-card.tsx src/features/trips/trip-receipt-card.tsx`
`node --experimental-strip-types --test --experimental-test-isolation=none tests/history.test.cjs`
