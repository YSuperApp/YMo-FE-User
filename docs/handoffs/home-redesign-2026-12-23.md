# YMo homepage redesign — 2026-12-23

## Scope and files

| File | Change |
| --- | --- |
| `src/features/home/home-screen.tsx` | Refined existing homepage composition, 900px booking card, visible mobile benefits, plain empty address placeholders, transparent promotion artwork. Existing handlers, catalog, promotions and routes retained. |
| `src/global.css` | Scoped responsive homepage styles; 1360px container, 80px desktop header, typography, spacing, focus, shadows, pill controls, mobile safe-area spacing and hover/reduced-motion states. Removed conflicting older homepage overrides. |
| `src/components/brand/app-icon.tsx` | Optional outline variants for homepage illustrations; default icons on other screens retained. |
| `assets/home/hero-wave.svg` | Decorative desktop gradient curve. |
| `assets/home/hero-wave-mobile.svg` | Mobile curve with a blue veil for readable text over the photograph. |
| `assets/home/promotion-vehicles.png` | Foreground extracted from existing promotion artwork, transparent and optimized to approximately 548KB. |
| `tests/home-responsive-browser.cjs` | Responsive geometry, real font loading, focus, assets/network, route overflow and screenshot checks. |
| `docs/handoffs/home-redesign-2026-12-23.md` | This verification and handoff record. |

## Design decisions

- Retained the bundled Vietnamese-capable Nunito Sans font and the current logo asset/BrandMark without modification.
- Desktop: 420px hero, 42/50px heading, 900px booking card, 54px address fields, 56px CTA, 164px promotion and four benefit columns.
- Mobile: 284px hero, three visible benefits, full-width booking card inside 14–16px gutters, vehicle icons above labels below 360px, two benefit columns and bottom navigation clearance.
- Tablet: two-row hero benefits where needed, a wide booking card and promotion artwork sized to avoid the secondary caption colliding with the vehicles.
- Existing navigation order retained consistently: home, schedule, wallet, history; account remains last on mobile.
- The SVGs are decorative backgrounds; all functional icons come from the existing Material Design family.
- Web media queries resolve geometry before hydration. Shared React Native styles remain available for native rendering. `!important` is used where web breakpoints must override React Native Web inline layout values.

## Verification

- `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build:web`: passed.
- `node --test tests/booking.test.cjs tests/design-system.test.cjs tests/web-hosting.test.cjs`: 16 passed.
- `tests/home-browser.cjs`: five viewport/theme cases passed, including address validation, swap, vehicle selection, confirmation navigation and existing tab destinations.
- `tests/visual-detail-browser.cjs`: seven widths passed, including loaded font/icon files, header spacing, pointer/keyboard focus and the booking journey editor.
- `tests/home-responsive-browser.cjs`: 16 viewport cases: 320×740, 360×800, 390×844, 430×932, 600×960, 820×1180, 1024×768, 1280×800, 1366×768, 1440×900, 1600×900, 1920×1080, 2560×1440, 844×390, 1024×600 and 390×420. Mobile-sized cases use Chrome touch/device emulation.
- Additional scenarios: effective CSS widths/device scales corresponding to 125% and 150% desktop zoom, 120% text sizing, and six existing routes checked for horizontal overflow at 320, 600, 820, 1024 and 1920px. Total: 20 recorded scenarios.
- No page console errors or failed asset requests observed in the homepage matrix. Screenshots reviewed during implementation; tablet caption collision and hero benefit contrast were corrected before final captures.
- Logo source/component diff remains empty. No changes to API contracts, authentication or booking validation/state handlers.

## Local screenshot artifacts

The browser runs write actual screenshots under `.expo/home-redesign/`, with `results.json` recording outcomes. Each viewport has `-top.png` and `-benefits.png` captures. The app uses an internal scroll view, so upper and lower captures show the real fixed header/footer behavior rather than a simulated full-page layout.

- Desktop: [1440px top](../../.expo/home-redesign/1440x900-top.png), [1440px lower](../../.expo/home-redesign/1440x900-benefits.png), [1920px](../../.expo/home-redesign/1920x1080-top.png).
- Tablet: [820px](../../.expo/home-redesign/820x1180-top.png).
- Mobile: [390px top](../../.expo/home-redesign/390x844-top.png), [390px lower](../../.expo/home-redesign/390x844-benefits.png), [320px](../../.expo/home-redesign/320x740-top.png).
- Focus and booking editor: `.expo/visual-detail-browser/`.

Artifacts are local ignored files, not build output committed to the repository. Browser scripts use `YMO_BROWSER_ORIGIN` (default `http://127.0.0.1:8082`) and the optional `YMO_PLAYWRIGHT_MODULE` path, matching existing browser tests.

## Verification limits

- Builds/previews used `EXPO_NO_DOTENV=1`; private API keys and production credentials were not loaded. Live Google Maps/billing and production ride creation were not exercised.
- Zoom scenarios verify layout reflow and device scale equivalents, not physical browser menu zoom.
- iPhone safe-area padding is implemented with `env(safe-area-inset-bottom)`. Physical iOS/Android browser bars, virtual keyboards and native installed-app rendering still need device checks.
- Existing manual-address/automatic-location availability behavior is preserved; this redesign does not introduce a new geolocation mechanism.
- Pre-existing map/configuration work in the workspace is outside this UI change.
