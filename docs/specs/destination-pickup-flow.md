# Destination-first home and pickup confirmation

## Objective
Match the user's two references: a blue city/vehicle hero with one destination field and booking CTA, four benefit tiles, promotional banner; then a dedicated pickup confirmation page with blue heading, address/search bar, interactive map, GPS/recenter and confirmation action. Preserve existing header and booking/quote/payment flow.

## Assumptions and boundaries
The supplied references authorize the design and navigation change. Reuse Expo/React Native, existing Places API and interactive Google/native map; no dependencies or backend changes. Artwork is decorative; fields/map/buttons remain real. No fabricated GPS/address or live discounts; retain existing promotion explanation. Store pending destination in tab-scoped storage for 30 minutes, never in URLs. GPS seeds a candidate which requires explicit confirmation, including coarse estimates. Denied GPS permits manual search/map selection. Existing booking only receives a complete validated journey.

## Structure and style
Home feature components; new `src/features/pickup/` for flow store/provider, selection hook and screen; `src/app/pickup.tsx`; hidden route in both shells. Preserve existing component/icon/font conventions, e.g. `<AppIcon name="pin" size={22} color="#0075FF" />`.

## Ordered implementation and verification
1. Write failing store tests for tab restore/expiry/validation and destination preservation. Implement pending flow state/provider, register route. Verify focused tests.
2. Write failing interaction tests for GPS candidate, manual search relocation, stale-response protection, confirm guards. Implement pickup selection and responsive page using existing map component. Verify focused tests and TypeScript.
3. Generate/inspect hero artwork; implement destination-only home, benefit/promotion layout matching reference. Validate empty destination and preserve selected coordinates into pickup step.
4. Verify desktop/mobile browser flow home -> pickup -> booking with synthetic/public landmark addresses. Cover denied GPS/manual fallback, Back, refresh, layout overflow. Never submit a real trip. Run relevant booking/places/maps/store tests, lint, typecheck and export if appropriate; document handoff.

## Commands
`npm run typecheck`
`node --experimental-strip-types --test --experimental-test-isolation=none --test-reporter=dot tests/pickup-flow.test.cjs tests/pickup-selection.test.cjs tests/booking.test.cjs tests/maps.test.cjs tests/places.test.cjs`
`node node_modules/eslint/bin/eslint.js src/features/pickup src/features/home src/app/pickup.tsx`
`node node_modules/expo/bin/cli export --platform web --max-workers 1`

## Success criteria
Home contains one destination input and no pickup/vehicle selector. Booking CTA opens pickup page while retaining destination. GPS/search/drag only update candidate pickup; manual edits invalidate stale coordinates and cannot be overwritten by late GPS/reverse results. Search centers map on resolved coordinates. Confirm requires an actual selected point and destination, then passes both to existing booking. No horizontal overflow at 320px, actions reachable on short screens, route hidden from primary tabs. No secrets or unrelated changes committed.
