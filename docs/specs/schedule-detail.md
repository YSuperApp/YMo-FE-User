# Schedule detail redesign

## Objective and acceptance
- Replace the schedule page's generic ActiveTripCard with a compact dedicated detail matching the supplied reference: tinted status banner with car/calendar artwork, trip-code chip, connected stops, three-column vehicle/distance/fare strip, cancellation section, support tile and outlined refresh action.
- Banner and actions reflect authoritative trip status. Display scheduled pickup time for upcoming trips; retain reminder opt-in, tracking, driver details, receipt and cancellation confirmation when applicable.
- Cancellation actor/time and payment come from the existing CustomerTrip contract. Missing cancellation reason is explicitly unavailable, never inferred. No backend changes.
- Keep the existing detail back navigation and request lifecycle. Fit narrow mobile widths and the existing 600px desktop content.

## Plan
1. Test a pure presentation model for all statuses, cancellation metadata and payment labels.
2. Add a dedicated schedule-detail component using existing icons, car artwork, support panel, tracking and modal components; connect only the schedule screen.
3. Verify model/component behavior, TypeScript and focused ESLint; inspect browser with the authorized synthetic fixture if available.

## Structure and conventions
`src/features/schedule/schedule-detail-model.ts` and `schedule-trip-detail.tsx`; tests in `tests/schedule-detail.test.cjs`. Use local StyleSheet styles and existing ThemedText/AppIcon conventions. No new dependency, schema or credentials.

## Commands
- `node --experimental-strip-types tests/schedule-detail.test.cjs`
- `npm run typecheck`
- `node node_modules/eslint/bin/eslint.js src/features/schedule tests/schedule-detail.test.cjs`

## Boundaries
Change schedule detail only; preserve shared active-trip screens and API compatibility. Do not invent cancellation reasons or payment/refund outcomes.
