# Universal navigation and platform boundaries — 01-003

## Ownership and layout

Route files in src/app stay thin: index.tsx and explore.tsx re-export feature screens; +not-found.tsx composes a shared error state. Screen composition is in src/features, reusable UI in src/components/brand and route metadata in src/navigation/routes.ts. Root layout owns providers/startup and delegates navigation to the platform-selected app-tabs module.

| Concern | Web / SSR | Android and iOS |
|---|---|---|
| Navigation shell | app-tabs.web.tsx, Expo Router headless tabs and real anchors | app-tabs.tsx, Expo Router JavaScript tabs styled to match the supplied design |
| Startup splash | platform/splash.web.ts no-op; document loading state | platform/splash.ts delegates installed Expo splash API |
| Theme | use-color-scheme.web.ts stable SSR snapshot then browser appearance | use-color-scheme.ts React Native appearance |
| Icons | AppIcon uses bundled Material Design Icons | Same glyph family and font preload through Expo Font |
| Content | Same feature screens, semantic tokens, layout mode | Same feature screens, semantic tokens, layout mode |

The web tab router uses fullHistory so tab changes preserve browser Back/Forward entries; aria-current identifies the active destination. App tabs use history and safe-area insets. Expo Router JavaScript tabs keep five visible destinations while leaving /explore navigable with href: null; NativeTabs hidden routes would make the existing service link unavailable. No additional navigator dependency was added.

Web media queries own pre-hydration geometry, top/desktop and bottom/mobile navigation. Native safe areas/tabs remain native components. Platform extensions are used only where APIs actually differ. Add future map, permission, storage or host adapters when their phases introduce real behavior, not speculative stubs.

## Public routes and deep links

| Screen | Route name | Web URL | Native custom scheme |
|---|---|---|---|
| Home | index | / | ymouser:// |
| Services | explore | /explore | ymouser://explore |
| History | history | /history | ymouser://history |
| Schedule | schedule | /schedule | ymouser://schedule |
| Wallet | wallet | /wallet | ymouser://wallet |
| Account | account | /account | ymouser://account |
| Booking confirmation | booking | /booking | ymouser://booking |

AppRoutes is consumed by both shells, internal links and 404 recovery. PrimaryNavigation defines the shared order: Home, Schedule, Wallet, History; Account remains the final mobile tab and a desktop header action. Keep route names/URLs stable; route authorization and data validation belong to the corresponding feature/backend. Shared navigation metadata does not grant access.

Booking is a hidden navigation destination, reachable from the home form or directly. On mobile it uses its own back/title bar and hides the brand header and bottom tabs; desktop retains the main header. Entered addresses and vehicle selection are passed through the per-app BookingProvider in memory, never in URL parameters or storage. A fresh direct visit or refresh displays an explicitly labelled example journey. See BOOKING.md.

Use Expo Router Link/router for in-app navigation. Expo Router owns incoming initial URLs and subsequent URL events; keep the configured ymouser scheme and typedRoutes. Do not add a second Linking listener or custom parser without an actual integration requirement. Query parameters currently have no business effect. No tokens or identity grants in deep-link examples. Unknown paths render the branded 404 and retain HTTP 404 on web; the return action replaces the invalid entry with home. Expo Router may retain inactive screens in the DOM: inspect visible elements, not the first matching heading.

Web direct links, refresh, click/keyboard navigation, back/forward and 404 recovery require real browser checks against the exported SSR app and deployed Vercel alias. HTTP integration tests assert destination text and main landmark for root/services with and without a query, both flat/nested unknown routes and HEAD. The SSR assertions also require exactly one aria-current destination matching the requested pathname. Run build:web before test:web.

## Native verification handoff

Android/iOS bundle exports prove Metro resolves the adapters and screens, not OS link delivery, native tabs interaction or installation. The app needs an installed development/release build with the configured scheme for custom-scheme testing. Phase 11 prerequisites remain D-013: confirmed identifiers, Expo project/account and Apple signing/device access. No native projects, identifiers or signing profiles were introduced here.

After an appropriate native build is installed, run npx uri-scheme open ymouser://explore --android (or --ios), then test ymouser:// and an unknown route. Repeat cold start and app already open, tab switching, system back, resume, safe areas and 404 recovery. Record build SHA/device/OS/results. These commands are a handoff plan and are not reported as executed. Universal/App Links need owner-controlled domain association and identifiers; not configured by this task.

References checked: [SDK58 Router](https://docs.expo.dev/versions/v58.0.0/sdk/router/), [platform modules](https://docs.expo.dev/router/advanced/platform-specific-modules/), [linking into the app](https://docs.expo.dev/linking/into-your-app/), [SDK58 splash](https://docs.expo.dev/versions/v58.0.0/sdk/splash-screen/).
