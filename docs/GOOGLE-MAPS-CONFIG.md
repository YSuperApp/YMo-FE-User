# Optional Web DEV Demo configuration (2026-12-25)

An opt-in protected Preview configuration separates the Maps JavaScript interactive key from the existing Embed key. Set EXPO_PUBLIC_GOOGLE_MAPS_WEB_MODE=auto to fall back to the old authorized Embed on detectable SDK errors; the point picker never treats an iframe as interactive. The optional same-origin Vercel Geocoding v4 adapter is DEV Preview-only, disabled by default, and leaves GPS coordinates, native reverse, Places search/details, Routes and fares unchanged. See [maps-demo-dev-2026-12-25](handoffs/maps-demo-dev-2026-12-25.md) for exact configuration, limits, test gate and rollback. Do not enable on Vercel Production or use an unrestricted paid key. Owner is still waiting for a Demo Key.

---

# Current booking map (2026-12-25)

Owner-approved temporary release: retain Web Embed and existing key after the deployed point picker returned Maps JS `Permission Denied.`. `EXPO_PUBLIC_GOOGLE_MAPS_WEB_MODE=embed` uses a driving preview, visibly labeled as such; it does not represent the actual motorcycle route. Booking now requires a confirmed coordinate at both stops. Search selections use the coordinates from Places details; GPS and selected map pins use the confirmed coordinates. Typed text is a search query only. Both Embed and backend route/quote requests receive the same coordinate pair. Old unconfirmed drafts can be edited but must not obtain fares. Routes whose decoded geometry is inconsistent with the confirmed stops or reported distance fail closed. Canonical labels inside the Google iframe remain provider-controlled. The app displays its confirmed addresses once in JourneyCard. All quotes and selected-mode distance/time come from the backend, independently of Embed.

When Maps JavaScript authorization is available, `sdk` mode draws the selected backend path without a browser Routes request; native maps continue drawing that path. Do not change keys, billing or authorization without owner approval. Full real-map mode-switch acceptance remains deferred.

The following sections document the earlier setup and testing checkpoints.
---

# Current Web renderer — official Google Share/Embed and interactive point selection

Web defaults to EXPO_PUBLIC_GOOGLE_MAPS_WEB_MODE=embed. Without a real booking, the public iframe shows the initial city viewport. With a real booking, it uses the official Maps Embed API `directions` mode with both selected coordinates or manually entered addresses. This requires EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY and Maps Embed API enabled/allowed for that browser key. Google manages the scripts and route rendering inside the iframe. Android/iOS keep their native Google SDK.

YMo cannot read clicks or provider errors inside the cross-origin iframe or set an authoritative pickup from iframe clicks. The route-preview iframe stays view-only. Home and edit-journey location fields explicitly open a separate interactive Maps JavaScript SDK picker, even when the route-preview mode is Embed. This requires Maps JavaScript API allowed for the Web key; if it fails, manual entry and explicit GPS remain available. EXPO_PUBLIC_GOOGLE_MAPS_WEB_MODE=sdk selects the SDK renderer, which now requests a real road path via the Google Routes JavaScript library and draws/cleans up polylines. SDK routing needs Maps JavaScript API and Routes API allowed for the browser key. Stale responses after address edits are ignored. Do not put Dispatch__GoogleRoutesApiKey in frontend configuration. These web route previews are not a backend fare calculation; native route drawing is separate.

Live check (2026-12-23): entering FPT HCM and Tôn Đức Thắng HCM and clicking Đặt xe ngay reaches `/booking` and sends both addresses to `/maps/embed/v1/directions`. Google currently rejects the configured browser key as unauthorized for this API. Enable Maps Embed API in APIs & Services → Library, allow it in the web key's API restrictions, retain website/referrer restrictions, then reload and verify the route. No Cloud configuration or billing settings were changed. Iframe `load` does not prove that Google accepted the request; browser inspection is required.

Local real Embed browser proof: Google map DOM/tiles displayed, Google/Terms attribution present, five widths320–1440, manual address editing PASS, no app SDK-key request or runtime error. Native bundle export is not native device UAT; full03-002 remains open for SDK/GPS/point selection acceptance.

Source: [Google Maps official sharing/embedding instructions](https://support.google.com/maps/answer/7101463?co=GENIE.Platform%3DDesktop&hl=en).

---

# Google Maps configuration

User uses Google Cloud platform keys (not the earlier Demo Key prototype). Local values belong in .env.local (ignored by Git). .env.example is a blank, shareable template. Do not put a backend key in FE, app.json, EXPO_PUBLIC variables or Expo extra.

| Platform | FE .env.local variable | Google Cloud restrictions |
|---|---|---|
| Web | EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY | Websites / exact allowed HTTP referrers; Maps Embed API for embedded directions; Maps JavaScript API for point selection; additionally Routes API for SDK routing. |
| Android | GOOGLE_MAPS_ANDROID_API_KEY | Android apps: com.ymo.user + SHA-1 of the certificate signing the actual development/release binary; Maps SDK for Android. |
| iOS | GOOGLE_MAPS_IOS_API_KEY | iOS apps: bundle identifier com.ymo.user; Maps SDK for iOS. |

Current package/bundle IDs were supplied by the owner in app.json; this change preserves them. app.config.ts reads the native variables into the react-native-maps config plugin. It retains app.json as the source of all other settings; app.json cannot evaluate process.env. Missing keys leave existing configuration functional; they do not enable a fake map. react-native-maps1.29.11 was installed with expo install for SDK58.

Web EXPO_PUBLIC values are embedded in client JavaScript. Native SDK keys are also extractable from the binary; absence of EXPO_PUBLIC is not a secrecy guarantee. Restrict keys by API and platform. Do not reuse a key across server/browser/mobile boundaries.

MapCanvas.web reads the Web variable in03-002; native MapCanvas explicitly selects PROVIDER_GOOGLE on both Android and iOS. Existing BookingMap now renders these adapters instead of a route illustration. Google resolves the actual journey endpoints for the web route preview; no app-side straight line or estimated distance is fabricated. Marker selection/current location does not change the journey draft. Key changes require rebuilding the native binary, not merely refreshing JS or OTA updating. No native project, emulator/device map or signed build was created in this config checkpoint.

For deployment, set the Web variable in Vercel's environment that tracks dev and rebuild. Set native variables in the intended Expo/EAS build environment; .env.local is Git-ignored and should not be assumed uploaded to cloud builders. Do not print expo config output with real key values in logs or reports.

BE already uses Dispatch__GoogleRoutesApiKey in its private .env through LocalEnvironment.Load. Owner permits reuse for server Routes requests; no BE source/env values were changed here. Actual API/IP restrictions, billing/quota and project ownership still require verification before any new live call. A Routes-only key does not automatically permit Places API (New); do not broaden a colleague's key/API restrictions without coordination. Customer search contract03-003 and routing04-002 remain separate tasks.

No Google API request or Cloud setting/billing change was made. Standard Cloud keys can incur usage charges; budget alerts alone do not cap charges. Earlier no-new-cost preference remains until explicitly changed.

Verification: typecheck/lint/Web+iOS+Android bundle exports PASS; synthetic empty/dual/iOS-only native key resolution + Expo CLI plugin resolution PASS; original app.json bytes preserved. npm audit currently reports14 high/2 moderate, no critical; affected plist/minimatch/xcode/icon/Expo packages already existed in the prior lockfile. Maps added only react-native-maps and @types/geojson; no audit advisory for either. Existing toolchain findings remain release/native-build follow-up11-001, not claimed resolved.

Sources: [Expo58 Maps](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/), [Expo environment variables](https://docs.expo.dev/guides/environment-variables/), [dynamic config](https://docs.expo.dev/workflow/configuration/).

## 03-002 verification checkpoint (23 December2026)

19 focused model/loader/Booking/SSR tests pass. SDK/GPS fixture browser checks cover denied/granted/timeout/unavailable/network failure, click marker and manual address editing at320/768/1024/1440 widths. Existing Booking regression passes six sizes/schemes. These are fixture UI results, not evidence of Google tile/ETA accuracy or device UAT.

Real Google attempt: SDK scripts HTTP200, then Permission Denied. Read-only Cloud inspection shows Maps JavaScript enabled and allowed by the Web key; opening Maps API leads to Create a billing account for ymo-development. No Billing form submitted, key revealed, quota changed or key restrictions weakened. Real map is still BLOCKED pending owner Billing decision; do not publish or claim a live map PASS. Three bounded browser diagnostics each requested the SDK once; do not infer usage cost or monthly free quota from them.

Location is one foreground request on explicit button press; it is not stored, sent to BE or used as the pickup. Background permissions/services are disabled. A15-second UI timeout falls back to manual entry; the provider native request has no cancellation API and is not a background location subscription. iOS Expo Go is deliberately not used as proof of custom Google Maps support; test a development binary in later native gates.

Run npm run test:maps and node --test tests/maps.test.cjs tests/booking.test.cjs tests/web-hosting.test.cjs after export. Browser harnesses use YMO_PLAYWRIGHT_MODULE if Playwright is external and YMO_BROWSER_ORIGIN (default localhost8086). tests/maps-browser.cjs uses intercepted SDK/GPS, no live Google calls. tests/booking-browser.cjs also intercepts Maps. tests/maps-live-browser.cjs refuses to run without --live, and needs actual Google project readiness. Keep generated results/screenshots under .expo, not version control.

## 2026-12-23 — owner-owned DEV keys and rotation

The active YMo User DEV configuration uses keys from Google Cloud project `YMo-Development`. Never commit actual key values, including in screenshots, logs, or handoff documents. The same environment variable names are preserved when moving to another (e.g. enterprise-owned) project.

| Deployment | Existing variable | Key to provision in new project |
|---|---|---|
| Render / YMo-BE-DevT | `Dispatch__GoogleRoutesApiKey` | Backend key permitting Places API (New), Geocoding API and Routes API |
| Vercel / ymo-fe-user (Production environment tracks dev) | `EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY` | Website-restricted Web key; Maps Embed API for default embed mode, Maps JavaScript + Routes APIs for SDK mode |
| Vercel and native build environment | `GOOGLE_MAPS_ANDROID_API_KEY` | Android key, Maps SDK for Android, package `com.ymo.user` and actual signing certificate SHA-1 |
| Vercel and native build environment | `GOOGLE_MAPS_IOS_API_KEY` | iOS key, Maps SDK for iOS, bundle `com.ymo.user` |

All four DEV values were replaced using `YMo-Backend-Dev`, `YMo-Web-Dev`, `YMo-Android-Dev` and `YMo-IOS-Dev`. On Render the temporary override `CustomerPlaces__ApiKey` was removed intentionally: the BE Places helper falls back to `Dispatch__GoogleRoutesApiKey`, so only one backend value needs rotation. Keep that variable **name** (shared contract with dispatch); it does not mean the value still belongs to Driver. Do not change another developer's environment or their key. Render reports successful deployment.

To rotate: (1) enable the required APIs, link an eligible Maps billing account, restrict keys to intended APIs/platforms; (2) replace each relevant value in Render / Vercel / Expo EAS (or Git-ignored .env.local for local builds); (3) Save and deploy Render, redeploy Vercel with the new environment, rebuild Android/iOS binary; (4) verify real autocomplete/details, GPS, route preview and native map before revoking the previous key. Do not rely on rotating only the Vercel native variables to update an already-installed native app. Restrict Web referrers to the precise deployment origins and required localhost ports; add new domain/referrer explicitly when changing hosts.

Current limitation: Maps Embed activation in the owner's existing project returned Google's separate Maps billing-account setup dialog for India. No payment configuration was changed. The key is configured on Vercel, but default embedded route rendering still requires Maps Embed API enabled and allowed by the key; an iframe load is not live route proof. Native keys have not been validated in signed device builds, and the Android application restriction needs the actual signing certificate SHA-1. No server key is exposed to frontend variables.

## 2026-12-24 — Phase 03 location picker

The route preview retains Embed by default. Map selection is an independent interactive SDK surface, using the same website-restricted browser key. Selecting a pin does not write the journey until confirmation; the picker starts at a previously selected coordinate when available. Reverse lookup is server-side, and a failed lookup offers explicit coordinate-only confirmation without inventing an address. One-tap foreground GPS remains independent of reverse lookup. Web SDK failures are sticky for the current page, so repeated picker opens do not reload a rejected script.

On Render DEV, an actual reverse request returned HTTP 503 (PLACES_UNAVAILABLE); provider log operation reverse reported BILLING_REQUIRED. Do not confuse functioning autocomplete/details or Embed routes with functioning Geocoding. No billing, key, API restriction or backend configuration was changed in this checkpoint. The browser key needs Maps JavaScript API for the picker; the existing private server key needs Geocoding API and working billing/authorization.

Verification on this source: typecheck, lint, 97 Node tests, Web export, Android/iOS bundle exports passed. Synthetic browser tests covered pin lookup/fallback, GPS, anchored suggestions and journey editing at five widths; the fallback harness passed denied/unavailable/timeout location, sticky SDK auth denial, and layout at 17 widths (320–2560px). These results are not real-device map/GPS acceptance or proof of live Geocoding.
