# YMo User — optional Google Maps Demo configuration
Date: 2026-12-25; applies to the Web DEV prototype/preview only.
This extends the confirmed-stops/fare/GPS patch on PR #4. It does not modify YMo BE, Driver, pricing, trip contracts, database, or native maps.

## Current state
Owner does not yet have a Maps Demo Key; billing support case remains separate. Do not generate keys using another account or evade Google eligibility restrictions. No provider request, payment, key rotation or Cloud configuration change was made for this implementation. Keep the active Vercel Production settings as-is.

## How the adapter works
- Web map mode "embed" (existing default) uses the legacy Embed key. Mode "sdk" remains strict. New "auto" tries Maps JavaScript, then displays read-only Embed on detectable SDK failure/auth failure/timeout. The location picker remains interactive-only; if SDK fails, users can return to search or GPS. The Embed iframe cannot confirm a pin or expose Google error content.
- Map path and fares continue to use the server-authoritative result for the confirmed coordinate pair; auto mode never requests an extra Google route just to draw the server path. Embed is driving-only and clearly labeled when shown. A separately confirmed motorcycle route still controls the motorcycle quote.
- Only Web reverse lookups (GPS labels and explicit map-pin confirmation) can opt into the same-origin Vercel POST endpoint, /api/ymo/reverse-geocode. The server calls Geocoding v4 once, using a server-only key header and a limited response field mask. The coordinate stays exact; the returned address is a display reference. On missing configuration, denial, timeout, quota, no result, or provider error, no paid-key fallback occurs. Existing coordinate-only confirmation is preserved. Web search/details and both vehicle quote requests continue to use the previous BE endpoints. Native uses the existing BE reverse route.
- The new proxy is disabled unless explicitly enabled and requires VERCEL_ENV=preview (rejects Production and missing environment). Restrict use to the protected private DEV Preview deployment. Same-origin validation, bounded body, no-store, no retries and a best-effort 100/day cap per running server instance are not user authentication or a globally enforced quota. Google Demo applies its account-level per-API quota; the service should not be exposed as a public production proxy. If Google only issues one Demo Key for both SDK and v4, the browser-visible usage means the key is not actually secret even if the server copy is in a private variable; do not reuse a paid unrestricted server key or publish a Demo deployment publicly. Use separate keys if Google permits.

## Obtain and configure (no payment)
1. In your personal Google account visit https://developers.google.com/maps/demo-key, select Get a Demo Key, and follow Google's eligibility flow. If Google still reports ineligible territory, stop and wait for Billing Support; do not bypass the restriction.
2. In Vercel > YMo FE User > Settings > Environment Variables, target Preview only (scope specifically to fix/confirmed-stops-fare-gps if available). Ensure Vercel system environment variables are available (Enable access to System Environment Variables) so VERCEL_ENV=preview is set by the platform. Keep Deployment Protection enabled and restrict access to the DEV team. Do not edit Production settings or Render.
3. Set the following values (never paste key values into Git or chat):

| Variable | Preview value |
|---|---|
| EXPO_PUBLIC_GOOGLE_MAPS_INTERACTIVE_API_KEY | Maps Demo Key |
| EXPO_PUBLIC_GOOGLE_MAPS_WEB_MODE | auto |
| EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY | keep existing authorized old Embed key unchanged |
| EXPO_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY | optional if the preceding legacy key already exists in Preview; otherwise add the authorized old Embed key |
| EXPO_PUBLIC_GOOGLE_GEOCODING_PROVIDER | demo-v4 |
| GOOGLE_GEOCODING_PROVIDER | demo-v4 |
| GOOGLE_GEOCODING_API_KEY | Demo Key valid for Geocoding v4 (server-only variable; Sensitive if available) |

4. Redeploy the newest Preview for PR #4. EXPO_PUBLIC values are compiled at build time. The proxy key is a server runtime environment variable; no key belongs in source. Run the new synthetic browser harness before opt-in real Google DEV test. Confirm SDK success, fallback, map-pin selection, GPS labels, equal coordinate pairs and valid route/quote. Live smoke can consume the existing old key's quota; no new billing approval is implied.

## Rollback
Set EXPO_PUBLIC_GOOGLE_MAPS_WEB_MODE=embed and EXPO_PUBLIC_GOOGLE_GEOCODING_PROVIDER=backend; remove GOOGLE_GEOCODING_PROVIDER or set disabled, and redeploy Preview. Remove the Demo config if unneeded. Existing old key, search, quotes, BE and native remain unchanged. For later production: use appropriate standard restricted keys (separate client/server), decide on production geocoder authorization/rate limit and test; do not simply put a standard paid key into the DEV-only endpoint or remove its guard without review.

## Verification
- PASS: lint, TypeScript, 127/127 Node tests, synthetic-config Web export, Android and iOS bundle exports, private test credential absent from Web client export. Native export is not device UAT.
- Node regression tests cover independent key selection, SDK-to-Embed decision, no fallback inside map picker, v4 reference address mapping without coordinate mutation, same-origin/size/input checks, opt-in and Production guards, provider failures (no retry), local cap, server route wiring and no BE reverse fallback when web-v4 is selected.
- Synthetic browser harness tests/demo-maps-browser.cjs requires an auto-mode Web build with fixture-sdk-key and fixture-embed-key, and demo-v4 flag. It intercepts all map/Places/quote/v4 calls. Actual browser run remains BLOCKED by missing Chromium executable in the current environment. Actual Demo provider validation is blocked until owner supplies a valid key.
- Official Google docs: https://developers.google.com/maps/demo-key and https://developers.google.com/maps/documentation/geocoding/reverse-geocoding (100 calls/day per supported API, testing/prototyping, provider quota/eligibility subject to Google).

## Vercel packaged-runtime regression
The initial Preview built successfully but returned HTTP 500 because the emitted API JS attempted to require a TypeScript source file missing from the function package. The reverse-geocoding adapter is now a checked, self-contained CommonJS server-only module explicitly included in the deployment, with no runtime imports from the TS client source tree. The hosting tests compile the API entry to CommonJS and stage only the deployable API/adapter files to catch this failure before release. Provider opt-in and Preview-only guards remain unchanged. Google Demo Key regional eligibility remains blocked; no paid billing action was performed.
