# Booking reference redesign

Objective: match the user-provided blue booking reference with a city/car banner, two balanced white panels, live map, distance/ETA strip, editable detailed addresses below the map, vehicle fares, preferences, highlighted total and gradient CTA. Per the user's follow-ups, omit the address/swap summary above the map and the traffic column. Preserve the user's earlier request to omit selected checkmarks.

Data boundaries: use existing journey, routing and quote/session hooks. Never invent traffic conditions, routes, prices or per-vehicle ETAs. Keep route errors, retry, quote expiry, disabled submission, authentication, trip recovery and receipts. No API/dependency changes. Long addresses wrap and mobile stacks the panels without horizontal overflow.

Structure: presentation in `src/features/booking`; existing route state/model formatting in `src/features/routes`; shared icon additions in `src/components/brand/app-icon.tsx`; web responsive geometry in `src/global.css`; decorative banner in `assets/booking`.

Plan / verification:
1. Add actual component rendering tests for no selected checkmarks, live metrics, absent metrics and editable addresses/disabled state. Verify failing tests first.
2. Implement banner/workspace/address summary + road metrics strip, then vehicle/options styling. Match existing typed React Native components, semantic accessibility labels and theme colors. Verify focused rendering tests and existing booking/route tests.
3. Check 390/1024/1440 desktop/mobile layouts using isolated public-landmark fixtures; no live booking writes. Run `npm run typecheck`, ESLint on changed sources, and `git diff --check`. Write concise handoff.

Commands: `node --experimental-strip-types --test --experimental-test-isolation=none tests/booking-redesign.test.cjs tests/booking.test.cjs`; `node node_modules/eslint/bin/eslint.js src/features/booking src/components/brand/app-icon.tsx`; `node node_modules/expo/bin/cli start --web --port 8090 --localhost`.
