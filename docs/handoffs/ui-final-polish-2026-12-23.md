# YMo User final UI polish - 2026-12-23

## Result and boundaries

Existing homepage polished against the desktop/mobile references supplied in the conversation. Logo and route order preserved. No Driver, backend/API, booking validation, pricing, session or payment changes. Native portrait lock preserved. Pre-existing app.json bundle identifiers and deleted .claude/settings.json were left untouched.

Home is now composed from HomeHero, HomeBookingCard, HomeVehicleSelector, PromotionCarousel and FeatureGrid. Shared React Native styles, HomeLayout and TypeWeight tokens support native and web; global.css contains DOM/SSR breakpoint handling. No additional runtime dependency.

## Acceptance evidence

| Item | Change | Verification / limits |
| --- | --- | --- |
| UI-01 | Bundled Be Vietnam Pro static weights 400/500/600/700/800, OFL license, shared text/input family | Actual browser font loading and Vietnamese display checked. CDP confirms BeVietnamPro-Bold/ExtraBold render the glyphs at 390/1440px; see font-render.json. Native font runtime pending. |
| UI-02 | 72px mobile header excluding safe area; 80px desktop header; heavier menu; consistent mobile label boxes | Header geometry and menu centering checked. Physical safe areas pending. |
| UI-03 | 380px desktop hero, content-driven mobile height, bottom SVG wave, protected blue copy area near 1024px | Geometry and key screenshots reviewed. Existing city artwork retained. |
| UI-04 | Explicit centered nowrap icon/label wrapper; all three buttons switch to vertical below 360px; native also considers fontScale | Center offset <=2px, shared direction, contained children, all selected states, pressed, keyboard and reduced motion checked. |
| UI-05 | Desktop default booking card 294px; 54px home fields; 56px CTA with 26px radius; 44px actions | Measured in browser. Validation and filled fields may grow the card intentionally. |
| UI-06 | 20px gap, heavier promotion text, separated artwork/content, Design System onAccent text on orange for readable contrast | Carousel interaction checked; artwork and copy visually reviewed. |
| UI-07 | 40px desktop / 36px mobile icons with pale circles, heavier titles, compact cards | Four desktop/two mobile-tablet columns; text wraps without font shrinking. |
| UI-08 | All 17 requested widths, landscape and low heights; scroll clearance and safe-area padding | Chromium/touch emulation verified. Physical iOS/Android browser UI and virtual keyboards pending. |
| UI-09 | Automated geometry plus visual review, actual before/after captures, existing behavior regression | See artifacts and exact verification below. Not blanket acceptance of untested devices. |

## Verification

- Lint and TypeScript passed without code warnings.
- Web build passed. Metro emitted the existing Node NO_COLOR/FORCE_COLOR environment warning.
- 16 booking/design-system/hosting tests passed.
- Existing home browser: five viewport/theme scenarios passed.
- Existing font/focus/journey-editor browser: seven widths passed.
- Responsive browser: 24 scenarios including 20 viewport pairs covering all 17 requested widths, landscape/low-height, two zoom-equivalent reflows, 120% text and six existing routes at five widths.
- Additional polish interactions: six widths/heights; all three selections, pressed screenshot, arrow-key radio selection, CTA above bottom navigation, validation focus, address swap, carousel and reduced motion.
- Android and iOS export succeeded with the new font assets. Export is not native visual acceptance. No adb/emulator or iOS simulator was available in this Windows session.

## Evidence and reproducibility

Local artifacts: ../../.expo/ui-final-polish/index.html opens a before/after gallery. Baseline captures are before-1440.png, before-1024.png, before-390.png and before-320.png, with corresponding lower captures. Screenshots are genuine viewport captures; the application has its own scroll view, so top/lower images preserve fixed header/navigation behavior.

Scripts use YMO_PLAYWRIGHT_MODULE for optional external Playwright resolution, YMO_BROWSER_ORIGIN for the target and YMO_SCREENSHOT_DIR for output. Run tests/home-responsive-browser.cjs and tests/home-polish-browser.cjs against a clean exported SSR preview or deployed URL. Existing home-browser.cjs and visual-detail-browser.cjs provide behavior/focus coverage.

The supplied mobile reference includes a device frame/status bar; comparisons use the content area rather than scaling that frame into the browser viewport. Font and logo follow the agreed choices, so reference pixel equality is not an acceptance criterion.

## Deployment and recovery

Initial preview: https://ymo-fe-user-mnis2dbh7-tdrake11s-projects.vercel.app (Vercel protection retained). Production: https://ymo-fe-user.vercel.app. Final deployment: dpl_HgkEKnB1eGLTKePMKPjHEVZiofge, https://ymo-fe-user-awxqlcsxr-tdrake11s-projects.vercel.app, READY. Deployment verification results are recorded in .expo/ui-final-polish/production/ and production-interactions/ after completion.

Deployment uses the existing Vercel project and environment configuration. .vercelignore excludes local environment files and artifacts from upload. No environment values are included in evidence. No git commit/push/merge was performed; deployment uploads the reviewed working tree. No temporary branch was created.

Rollback if needed: restore the previous production deployment from the project's Vercel deployment history, then recheck the home and booking routes. No data migration or backend rollback is required.

## Review notes

- Visual review found and corrected the 768-820px hero-copy boundary, inconsistent 320px bottom-navigation label heights, and image capture timing.
- Promotion badge uses the existing onAccent/Accent Design System pair instead of low-contrast white small text on bright orange.
- Font loading follows the installed Expo SDK 58 Font API: https://docs.expo.dev/versions/v58.0.0/sdk/font/ .

## Outstanding manual acceptance

- Android and iOS native rendering, actual font weight selection, dynamic text, safe areas and physical virtual keyboard behavior.
- Actual Android Chrome/iOS Safari device browser testing; desktop Chromium touch emulation does not establish these results.
- Final owner visual acceptance against the supplied references.

## Final measured production values

Final capture rechecked BeVietnamPro-ExtraBold via CDP at 390, 1199 and 1440px. At 1199/1440px the hero is 380px and booking card 294px; at 390px they are 300px and 280px. Promotion gap is exactly 20px in all three. Final-measurements.json records the actual values and the Design System badge color. Reference-sized desktop capture: .expo/ui-final-polish/production/reference-1199x1312.png.

## Reviewable artifacts

- [Before/after gallery](../../.expo/ui-final-polish/index.html)
- [Production desktop](../../.expo/ui-final-polish/production/reference-1199x1312.png)
- [Production mobile top](../../.expo/ui-final-polish/production/390x844-top.png)
- [Production mobile lower](../../.expo/ui-final-polish/production/390x844-benefits.png)
- [Verification summary](../../.expo/ui-final-polish/verification-summary.json)

The final production matrix passed all 24 scenarios and the final production interaction run passed all six scenarios. Automated evidence does not mark native/device acceptance or owner visual approval as passed.

## Git publication requested by owner

Owner explicitly requested pushing the current code and verifying https://ymo-fe-user.vercel.app/. Publish the reviewed Home composition, bundled fonts, native identifiers and deployment ignores together with the Places fields already integrated in HomeBookingCard. Earlier CLI-only deployment notes remain historical. Backend provider availability must be reported from actual browser responses, without mocks or a Google-success claim.30 focused tests, lint/typecheck and Web export passed before this publication.
