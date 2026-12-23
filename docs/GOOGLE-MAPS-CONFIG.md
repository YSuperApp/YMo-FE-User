# Current Web renderer — official Google Share/Embed

Web defaults to EXPO_PUBLIC_GOOGLE_MAPS_WEB_MODE=embed to show an actual Google map immediately. The public iframe URL was copied from Google Maps → Share or embed map → Embed a map for the initial city viewport. No user-provided key is used by the app in this mode. Google manages scripts inside its own iframe. Existing client keys are retained; Android/iOS keep their native Google SDK.

Embedding is a view-only integration for YMo: users can explore Google Maps, but the app cannot read clicks across the Google iframe, set an authoritative pickup, or draw a server route there. API-only position/selection controls are hidden in Embed mode. Manual address editing still works. EXPO_PUBLIC_GOOGLE_MAPS_WEB_MODE=sdk selects the retained SDK renderer; run SDK-specific harnesses only against a server started in that mode. These modes must not be confused in acceptance evidence.

Local real Embed browser proof: Google map DOM/tiles displayed, Google/Terms attribution present, five widths320–1440, manual address editing PASS, no app SDK-key request or runtime error. Native bundle export is not native device UAT; full03-002 remains open for SDK/GPS/point selection acceptance.

Source: [Google Maps official sharing/embedding instructions](https://support.google.com/maps/answer/7101463?co=GENIE.Platform%3DDesktop&hl=en).

---

# Google Maps configuration

User uses Google Cloud platform keys (not the earlier Demo Key prototype). Local values belong in .env.local (ignored by Git). .env.example is a blank, shareable template. Do not put a backend key in FE, app.json, EXPO_PUBLIC variables or Expo extra.

| Platform | FE .env.local variable | Google Cloud restrictions |
|---|---|---|
| Web | EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY | Websites / exact allowed HTTP referrers; Maps JavaScript API. Enable other browser libraries only when actually used. |
| Android | GOOGLE_MAPS_ANDROID_API_KEY | Android apps: com.ymo.user + SHA-1 of the certificate signing the actual development/release binary; Maps SDK for Android. |
| iOS | GOOGLE_MAPS_IOS_API_KEY | iOS apps: bundle identifier com.ymo.user; Maps SDK for iOS. |

Current package/bundle IDs were supplied by the owner in app.json; this change preserves them. app.config.ts reads the native variables into the react-native-maps config plugin. It retains app.json as the source of all other settings; app.json cannot evaluate process.env. Missing keys leave existing configuration functional; they do not enable a fake map. react-native-maps1.29.11 was installed with expo install for SDK58.

Web EXPO_PUBLIC values are embedded in client JavaScript. Native SDK keys are also extractable from the binary; absence of EXPO_PUBLIC is not a secrecy guarantee. Restrict keys by API and platform. Do not reuse a key across server/browser/mobile boundaries.

MapCanvas.web reads the Web variable in03-002; native MapCanvas explicitly selects PROVIDER_GOOGLE on both Android and iOS. Existing BookingMap now renders these adapters instead of a route illustration. No route is inferred from address text; marker selection/current location does not change the journey draft. Key changes require rebuilding the native binary, not merely refreshing JS or OTA updating. No native project, emulator/device map or signed build was created in this config checkpoint.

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
