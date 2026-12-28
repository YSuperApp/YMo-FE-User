# Booking confirmation reference

Match the supplied reference: white rounded modal, car badge and heading/subtitle, decorative car/city/pin illustration, live pickup/destination timeline, distance/ETA/vehicle strip, highlighted fare, cash payment row, close/cancel and primary confirmation. Wide screens use two columns; small screens stack and scroll within viewport.

Pass existing journey, selected vehicle, current route and quote explicitly. Never fabricate route metrics, fares or payment methods. Hide unavailable metrics and block expired/missing quotes and busy/uncertain submissions. Cancel/close only dismiss; only explicit confirmation calls the existing booking handler. Guest flow keeps the separately designed login prompt. Offers/payment dialogs retain existing behavior.

Plan: add failing component/integration tests; create illustration and dedicated modal; wire only the authenticated booking branch; run focused tests, TypeScript, scoped ESLint and browser checks with fixtures only. Preserve in-progress GPS fallback work and verify it before handoff. No dependency/backend/schema changes.

Commands: `npm run typecheck`; `node --experimental-strip-types --test --experimental-test-isolation=none tests/booking-login-modal.test.cjs tests/booking.test.cjs tests/map-location.test.cjs tests/maps.test.cjs`; `node node_modules/eslint/bin/eslint.js src/features/booking src/features/maps/use-map-location.ts src/features/places/place-search-field.tsx`.
