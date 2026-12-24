# Customer location selection

Shared Places client and fields support autocomplete after350ms, cancellable details, GPS/reverse lookup, and explicit coordinate-only confirmation when reverse lookup fails. Input edits invalidate old coordinates. JourneyDraft stores optional pickupPlace/destinationPlace in memory; no address/coordinate in URL or browser storage. Rendering needs no API configuration; lookup failures retain manual entry.

EditJourneyModal is integrated. HomeBookingCard integration is applied locally over the owner's concurrent uncommitted Home redesign and intentionally excluded from this feature commit. Preserve that UI work; before publishing it, keep onPlaceSelected bindings, clear selected place on text changes, copy only matching selected coordinates, and swap both text and selected place.

Native/SDK Web render actual selected coordinates and fit both stops. Default Web Embed remains a view only and explicitly reports that selected stops cannot be plotted there. No inferred coordinates for example/manual addresses, no fabricated pins or route.

BE endpoints are POST /api/customer/places/autocomplete, /details, /reverse. CustomerPlaces is OFF on Render at this checkpoint, so lookup503 is expected until Google provider acceptance and owner activation. No frontend server key. SDK Web remains opt-in through existing EXPO_PUBLIC_GOOGLE_MAPS_WEB_MODE=sdk; native device acceptance is outstanding.

Verification: node --test tests/places.test.cjs; npm run typecheck; npm run lint. Browser harness tests/places-browser.cjs defaults to /booking modal and synthetic API/GPS fixtures. Set YMO_PLAYWRIGHT_MODULE, YMO_BROWSER_ORIGIN and optionally YMO_BROWSER_MAP_MODE=sdk; set YMO_TEST_HOME_PLACES=true only with Home integration applied. YMO_PLACES_EVIDENCE_DIR sets output location. Passing fixtures is not live Google acceptance.

Owner now requested publishing the current Home UI working tree. HomeBookingCard bindings, coordinate invalidation and swap are included with the UI commit; the earlier note about excluding that Home refactor applies only to5c15fb7. Render Places is now ON and uses Dispatch__GoogleRoutesApiKey after removal of the agent-created CustomerPlaces__ApiKey override. Most recent API retry still returned503, with internal Geocoding BILLING_REQUIRED and autocomplete upstream403. This publication does not change Google keys/settings or backend availability.

## 2026-12-23 — one-tap GPS and live typing
Home and edit-journey fields now accept the valid GPS point immediately as “Vị trí hiện tại” (null provider place ID/address). GPS never depends on a reverse-geocode request or second confirmation; only map-pin selection keeps its existing address/fallback flow. The selected coordinates are used for routing, and edits invalidate them as before. Autocomplete refreshes after two characters and 300 ms of inactivity, resumes after keyboard dismissal, cancels stale requests, and shows loading during the debounce. Public User Places still depends on a working server-side Google Places key; no key or new provider is bundled.

Verification on exact dev source (assets verified against Git hashes): npm ci, npm run typecheck, npm run lint, npm run build:web and all 95 node tests passed. Browser fixture: Home search prefixes, GPS for both Home fields and booking edit, no reverse call for GPS, selected coordinates, typing/change invalidation on 320/768/1440 widths passed. Fixtures do not establish Google live or native-device UAT. Existing provider failure was reproduced on Vercel DEV and confirmed in Render logs (autocomplete upstream 403, reverse BILLING_REQUIRED).

## 2026-12-23 — anchored search overlay and key migration

Both Home fields and the EditJourneyModal render search/loading/empty/error states in an absolute overlay anchored six pixels below the focused text field. The popup scrolls within the available viewport and does not occupy layout space; location and booking controls retain their positions. An overlay host outside the scrolling content handles stacking and re-measurement on layout/scroll; selecting suggestions still uses Places details. GPS remains one tap, independent of reverse geocoding. No change to endpoints, shared data contracts, or Driver code.

Verification: typecheck, lint, Web export, all 95 node tests pass. Synthetic browser fixtures passed at 320/360/768/1024/1440; comparing pickup/destination/submit geometry before/after typing confirms no shift, and the popup remains anchored below each input. Both keyboard and click selection, coordinate invalidation, booking edit and GPS flows are covered. Native device UI remains unverified.

Render DEV now uses the owner's `YMo-Backend-Dev` for the existing `Dispatch__GoogleRoutesApiKey`; Places override removed because the helper falls back to that variable. Vercel values for Web, Android and iOS were updated to the owner's existing keys. See GOOGLE-MAPS-CONFIG.md for rotation and unresolved Maps Embed billing prerequisite.

## 2026-12-24 — Phase 03 interactive picker and fallback

Home pickup and destination map pins now open the location picker; the journey edit dialog also exposes it on Web. The default Embed route preview is kept separate from Maps JavaScript selection. Pending suggestions are cancelled before opening the picker. A confirmed point preserves its exact coordinates even when reverse geocoding returns a different provider centroid; if reverse lookup fails the user may explicitly use the selected coordinates instead. Journey validation compares confirmed coordinates when both are available, so distinct GPS points sharing a label are valid and identical points are rejected.

Run `npm run typecheck`, `npm run lint`, `node --test tests/*.test.cjs` and a Web export. With the exported fixture app served locally, set `YMO_PLAYWRIGHT_MODULE` and `YMO_BROWSER_ORIGIN`. Run `YMO_TEST_HOME_PLACES=true YMO_BROWSER_MAP_MODE=embed node tests/places-browser.cjs` and `node tests/phase03-fallback-browser.cjs` to test location denial, SDK denial and responsive layout. Both harnesses intercept provider and GPS requests; do not treat their PASS as live-provider acceptance. Android and iOS JS bundle export is not a signed device build.

Real Render reverse lookup still returned 503 with provider BILLING_REQUIRED on this date; real mobile-device UAT remains outstanding. No backend code, billing or credentials were changed.
