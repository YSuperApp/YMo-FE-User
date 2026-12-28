# Customer trips: driver screen parity

## Objective and accepted reference
The user requests the same trip-history page and search controls as YMo-Driver. Reference: `YMo-Driver/src/app/(tabs)/trips.tsx`, `trip-list-item.tsx`, `trip-status-filter.tsx`, and `trip-date-picker.tsx`. The driver searches by status and calendar day; it has no text-search field.

## Success criteria
- Match the 600px white list column, blue compact heading, status/calendar icon controls, calendar dialog, collapsible day rows, and compact divider-based trip rows. Keep the customer app navigation.
- Status options: all, completed, cancelled. Unmatched customer trips remain visible and distinctly labelled under all.
- Status/day filters query all owner-scoped history before keyset pagination. Changing filters resets pagination and collapse state, aborts stale reads, and never displays another owner's data.
- Day boundaries use Asia/Ho_Chi_Minh (UTC+7), consistent with the customer's existing CreatedAt-based history. Keep existing ordering/cursor compatibility.
- Preserve detail/rebook flows, guest gate, refresh, errors, empty/reset and loading-more states. Cancelled fares remain estimates.

## Contract and boundaries
Extend GET `/api/customer/trips/history` with optional `status=all|completed|cancelled` and `date=YYYY-MM-DD`; invalid input returns existing HISTORY_INVALID/400. Existing callers and responses remain valid. Add optional distance/payment-method summary fields from existing quote-bound booking data; no schema change or invented values. Never copy driver credentials, create trips during verification, alter billing, or deploy without an explicit request.

## Plan / ordered slices
1. Test and implement server filtering plus customer client query/date helpers.
2. Adapt driver calendar/status controls and day-collapse behavior to customer components.
3. Match the list layout and rows, preserving customer details.
4. Run API/model/date tests, typecheck/lint and synthetic browser scenarios including pagination/races/mobile overflow; update handoff.

## Implementation conventions and commands
Expo 58 / React Native / TypeScript, existing hooks and feature-local components; .NET 8 / EF Core for backend. Example: `useHistory({status, date})`; filters are explicit, not hidden local first-page filtering.

`npm run typecheck`
`node node_modules/eslint/bin/eslint.js src/features/history src/components/brand/app-icon.tsx`
`node --experimental-strip-types --test --experimental-test-isolation=none tests/history.test.cjs`
`dotnet test tests/YMo.Driver.Tests/YMo.Driver.Tests.csproj --filter FullyQualifiedName~CustomerBookingDispatchTests.History --no-restore`
