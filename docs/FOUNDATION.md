# YMo User — universal frontend foundation

Task 01-001, 2026-12-22. Baseline: dev fce68b7e71353642382e916ebdd1144fcd05cea9. One repository supports Web, iOS and Android using the existing Expo SDK 58 / React Native / TypeScript / Expo Router. This plan does not claim native installation, signing or device UAT.

## Toolchain and commands

Use Node 24 and the committed npm lockfile. Windows PowerShell may require npm.cmd/npx.cmd rather than .ps1 shims; do not change machine execution policy. Install dependencies with npm ci; add Expo dependencies with npx expo install after checking the SDK 58 documentation.

| Purpose | Command |
|---|---|
| Reproduce dependencies | npm ci |
| Lint | npm run lint |
| Strict types including Expo CSS / Node server adapter | npm run typecheck |
| Web SSR export | npm run build:web |
| HTTP behavior tests against real exported Vercel SSR handler | npm run test:web (after build:web) |
| SDK package compatibility | npx expo install --check |
| SDK/config diagnostics | npx expo-doctor |
| Android JavaScript / Hermes export only | npx expo export --platform android --output-dir .expo/baseline-android |
| iOS JavaScript / Hermes export only | npx expo export --platform ios --output-dir .expo/baseline-ios |
| Interactive development | npm start, npm run android, npm run ios, npm run web |

The native export output directories are ignored; do not commit dist, .expo, node_modules, generated ios/android projects or secrets. An exported bundle is not an APK/IPA or a device compatibility result.

## Routing and responsibility boundaries

Routes stay in src/app. Shared UI is in src/components; hooks, constants, APIs and domain behavior stay outside route files. Existing app-tabs.tsx and app-tabs.web.tsx are platform-specific navigation adapters. Share types/domain logic across Web/iOS/Android; introduce platform files only for real API differences. Do not hand-create native ios/android directories.

Keep the existing ymouser URL scheme and typed routes. Confirm nested direct URLs and hard refresh on deployed web; verify native deep-link handling with actual development builds when those builds exist. Host bridge/auth and customer session integration are later tasks, not login UI invented for this baseline.

## Test runner

The existing Node built-in test runner executes tests/web-hosting.test.cjs without an additional test framework. It starts an ephemeral local HTTP listener using the actual api/index.ts Vercel adapter and exported SSR bundles. Task 01-003 expands coverage to seven cases: root/services with and without queries, flat/nested unknown-route 404 and HEAD without body. Destination content, landmarks, navigation anchors and exported scripts are asserted. There are no mocked booking/map/payment/Driver operations in these tests.

Run build:web before test:web. A missing export must fail rather than silently skip. Node 24 supports the TypeScript server-entry loading used by this runner. This is hosting coverage, not native UI coverage. Add focused domain/adapter tests as behavior is introduced. If React Native interaction tests become necessary, choose the SDK-compatible jest-expo/React Native test tools at that time; do not preinstall unused frameworks. Native device checks and Customer E2E remain separate.

## Native development / preview plan

| Stage | Android | iOS | Evidence required |
|---|---|---|---|
| Bundle baseline | Export Android bundle in this checkout | Export iOS bundle in this checkout | Actual command result, source SHA; not an installed app |
| Development build | Confirm application ID/Expo project, then SDK-compatible expo-dev-client and Expo Build development profile | Confirm bundle ID, Apple account/device provisioning, then development profile | Build ID, source SHA, installable artifact, device/simulator |
| Preview | Internal distribution after identifiers/signing and profile are configured | Internal distribution/TestFlight after account/signing are configured | Build ID and installation evidence; no public submission |
| Real-device UAT (Phase 11) | Startup, navigation, safe areas, keyboard, permission denial/recovery, network loss, resume and feature parity | Same; add platform provisioning/permission checks | Device/OS/build ID, observed pass/fail and issues |

Expo Go can be used only where installed modules are supported; it is not proof that custom native modules run. Development builds are required for native dependencies/configuration outside the available Expo Go runtime. Rebuild after native dependencies or native configuration change. Configure native behavior through app config/plugins, not hand-edited generated folders.

Do not run build:configure, initialize a remote Expo project, select production identifiers, upload signing material or submit to stores during this task. Required before a real native build: owner-confirmed Android/iOS identifiers, Expo account/project access and appropriate Apple signing/device access. These are D-013 / Phase 11 inputs, not blockers for independent FE foundation work.

## Verification and limits

Web deployment evidence for dev fce68b7 is in the coordination workspace report reports/2026-12-22-DEV-BASELINE.md: Vercel Ready/source SHA, root + direct /explore/browser + assets, unknown-route 404 and HEAD. Final 01-001 lint/type/runner/compatibility/native-export outcomes are recorded in the workspace work log; do not infer pass from a command listed in this plan.

No Customer API integration, real map, Driver dispatch, production authentication, native installation or device smoke is claimed. Coordinate shared BE changes and keep Driver/session/statistics/income in Quyen's scope. Dispatch alone owns its daily completed-trip count for ranking when Phase 07 is implemented.

References checked for this plan: [SDK 58](https://docs.expo.dev/versions/v58.0.0/), [development builds](https://docs.expo.dev/develop/development-builds/introduction/), [Expo Build](https://docs.expo.dev/build/introduction/).

## Phase 11 dependency maintenance (26/12/2026)

- Stay on Expo SDK 58. The SDK-compatible patch set is `expo ~58.1.5`, `@expo/ui ~58.2.1`, `expo-linking ~58.0.18`, `expo-router ~58.1.2` and `expo-splash-screen ~58.0.16`; `expo install --check` reports all packages up to date. Do not downgrade Expo to SDK52 merely to satisfy `npm audit fix --force`.
- `@expo/fingerprint@0.22.0` currently requests `minimatch ^10.2.6`, affected by [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) and [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4). Use the narrowly scoped `@expo/fingerprint -> minimatch 11.0.21` npm override (already resolved in this lockfile for TypeScript-ESLint). This is intentionally outside upstream's declared major range: the fingerprint path-matching API and CLI were checked; the override-only before/after native fingerprint hashes and 39 source entries matched. Keep Node 24, rerun `npm ci`, `npm audit`, `expo install --check`, native fingerprint, lint/typecheck, Web+native exports and UI regressions whenever changing/removing this override. Remove it when Expo's SDK-compatible fingerprint dependency selects a patched release itself. Audit covers the resolved known advisories at the time, not a guarantee of runtime security or signed builds.
