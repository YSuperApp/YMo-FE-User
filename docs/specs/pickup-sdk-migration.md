# Pickup map: Google Maps JavaScript SDK

User explicitly requested replacing the embedded pickup map with the SDK. Always render the SDK on the web pickup page, retain the fixed center pin and drag-end center selection, and remove embed fallback so the “Open in Maps” iframe button cannot return. Keep the app's removed zoom/GPS/address overlays absent. Preserve Google's required attribution, exact-coordinate booking, address errors/retry and native fixed-pin behavior.

Plan: write failing SDK-only/error-state tests; replace pickup wrapper and remove unused embed projection implementation; change only the web map-mode setting in the existing local `.env` and update its example/docs; verify native/web types, lint, focused map/pickup tests, fixture browser scenarios (success and SDK denial), and a live SDK smoke without real bookings. API key values and backend/cloud configuration are unchanged. Google Billing rejection may prevent the live SDK from working; report that separately from the code migration.

Acceptance: pickup never renders an iframe; pin remains centered and user pan updates exact coordinates; SDK errors show an actionable state without silently returning to embed; no removed app controls reappear; success and failure tests pass. No secrets are staged or committed.

Commands: `npm run typecheck`; `node node_modules/eslint/bin/eslint.js src/features/pickup`; `node --experimental-strip-types --test --experimental-test-isolation=none --test-reporter=dot tests/pickup-map.test.cjs tests/pickup-selection.test.cjs tests/pickup-flow.test.cjs tests/maps.test.cjs tests/map-location.test.cjs`.
