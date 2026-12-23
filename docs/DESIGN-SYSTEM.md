# YMo design foundation — Task 01-002

One Expo repository supports Web, iOS and Android. Shared components live in src/components/brand, screen composition in src/features, routes in src/app and semantic tokens in src/constants/palette.ts and theme.ts. No additional runtime dependency.

## Brand and tokens

The app intentionally uses the light palette on web, iOS and Android, including when the operating system prefers dark mode. The shared useTheme hook, router theme, Expo userInterfaceStyle and browser color-scheme follow this policy to match the supplied reference. Browser regressions assert white navigation, booking and vehicle-selection surfaces under both system appearances.

Typography uses bundled Be Vietnam Pro with Vietnamese coverage, registered through Expo Font during SSR and native startup. Static faces 400/500/600/700/800 and the SIL Open Font License live in assets/fonts/. Body uses 400, secondary labels 500-600, navigation/vehicle choices 700 and home display/CTA 800. Inputs share the family and explicit line height. Native rendering still requires device acceptance.

The shared TextField keeps its label and text in separate line boxes. Focus changes the outer rounded field border and adds a faint outside shadow; inputs do not receive the global rectangular focus outline. Keyboard focus remains visible on buttons, links and radios. Desktop navigation uses four equal grid cells inside an explicitly centered 1360 px navigation container, preserving Home, Schedule, Wallet, History order. tests/visual-detail-browser.cjs checks actual loaded fonts, equal menu widths, viewport centering and label/input bounds under mouse and keyboard focus at 320-1920 px on both home and journey editing.

The supplied 1254×1254 logo is preserved byte-for-byte at assets/brand/ymo-logo.webp. SHA-256: f6f372019e0f3699d94751659c26f564329d89b0ca2095ac0caccbe58844dab5. The PNG is a same-size format conversion for Expo favicon/icon/splash tooling; no crop, recoloring or redrawing. Native icon masking/splash appearance needs a real build/device in Phase 11.

| Token | Light | Dark |
|---|---|---|
| Primary / onPrimary | #0055EB / #FFFFFF | #A9C1FF / #102349 |
| Background / surface | #F4F7FB / #FFFFFF | #101A2B / #18243A |
| Text / secondary | #142441 / #52627A | #F3F6FF / #B3C1D8 |
| Accent / onAccent | #FF9400 / #4D2E05 | #FFB849 / #382300 |

These are the implemented baseline, open to owner visual review. Use semantic color pairs, system sans fonts, body 16, caption 12, title 24 and display 32–44. Reuse existing spacing steps plus compact 12 and section 48. Control radius 12, panel 24, maximum content width 1240. Tablet breakpoint 768; desktop 1024. Controls have minimum 48px height and visible focus.

## Layout and states

Mobile uses a safe-area header, stacked content and five bottom destinations. Desktop uses top navigation. Home and service routes remain / and /explore, with /history, /schedule, /wallet and /account added for the reference navigation. Web media queries resolve navigation and content geometry before hydration; useLayoutMode uses a stable server snapshot for shared components. The homepage now follows the supplied blue/orange reference with a city hero, overlapping booking form, promotion banner and desktop benefit cards. See HOME-REDESIGN.md for assets and behavior.

ActionButton handles pressed/focus/disabled/busy. FeedbackState handles loading skeleton, empty and error states with announcements; route and root error boundaries support recovery. PageShell owns scrolling and spacing. Loading fallback/error boundary are wired; forcing a production runtime crash is not part of verification.

The homepage allows address entry, swapping and vehicle selection, and opens /booking. Booking uses a labelled illustrative map and reference fares from the supplied design; its final action explains that service is unavailable. No actual trip, charge, route calculation, wallet balance or authoritative quote is created. Service descriptions are informational only, with nominal 4/7 seats. Permission/reconnect-specific flows follow their actual integration phases. The transparent full logo is used by BrandMark; original square assets remain available for installed app icons.

## Verification

Run npm run lint, npm run typecheck, npm run test:design, npm run build:web, then npm run test:web. The design checks cover eight active text/color pairs per mode at WCAG AA and original-logo integrity; HTTP tests cover direct routes, 404, HEAD, linked assets and the TabList Slot hydration regression. Export Android/iOS bundles with Expo before native handoff. Browser checks must include narrow mobile, tablet, desktop, keyboard navigation, light/dark, route recovery and console errors. Exporting a Hermes bundle does not prove installation/device behavior.

## Final home polish

HomeLayout and TypeWeight in theme.ts define shared home dimensions and weight roles. The home feature is composed from Hero, BookingCard, VehicleSelector, PromotionCarousel and FeatureGrid, with shared React Native styles and web-specific SSR/media-query rules. Desktop hero is 380px, default booking card 294px, CTA radius 26px, promotion gap 20px and mobile header 72px excluding safe area. Cards grow with labels and validation. See handoffs/ui-final-polish-2026-12-23.md for verification and device limitations.
