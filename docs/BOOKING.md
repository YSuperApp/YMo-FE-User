# Vehicle selection and reference fares

The /booking route follows the supplied desktop/mobile references. Desktop keeps the main header and uses a journey/map column beside vehicle selection, payment preferences and subtotal. Mobile hides the global header/tabs, supplies a back/title bar and stacks the same content.

The shared PrimaryNavigation order is Home, Schedule, Wallet, History, with Account last on mobile and in the desktop avatar. No existing URL was renamed.

## Behavior and integration boundary

- Home validates addresses and opens /booking with the selected journey. Web keeps a validated draft in tab-scoped sessionStorage for up to 30 minutes after the last edit, preserving addresses, selected coordinates and vehicle across refreshes. No addresses in app page URLs or logs. An empty/expired/invalid draft shows a choose-addresses prompt; sample addresses are never silently substituted.
- Vehicle changes update the selection, accessible checked state and subtotal immediately. Reference amounts from the design are 28,000 / 98,000 / 138,000 VND; these are UI examples, not computed estimates or binding quotes.
- Web uses the real Google route preview described in GOOGLE-MAPS-CONFIG.md. Restoring the tab draft also restores the same route endpoints. Geolocation only runs on an explicit location action.
- Journey editing validates missing, equivalent and overlong addresses. Changes preserve the selected vehicle. The three reference fares do not pretend to recalculate for an edited route.
- Payment defaults to a cash preference. Wallet shows its unavailable state without a balance. Offers display their unavailable state. The booking button opens a service-availability explanation and sends no booking/payment request.
- RadioOption uses platform-specific keyboard handling on web: Space, arrow keys, Home and End, with one tab stop per group. App screens keep React Native press/accessibility behavior.

Backend inspection found no customer quote or booking API. Connecting maps, route geocoding, quote expiry, discounts, actual payment methods and authenticated booking submission is subsequent integration work.

## Assets and prompts

Assets were generated with the built-in image_gen tool, then encoded as application assets. No runtime image service or dependency was added. Final paths:

- assets/booking/route-illustration.jpg
- assets/booking/bike.png
- assets/booking/car4.png
- assets/booking/car7.png

Prompt set:

1. A landscape 16:9 navigation map illustration: pale gray city blocks, fine white streets, green parks and a cyan river; one vivid blue route from lower left GPS dot through two bends to an upper right orange pin. No labels, UI, text, borders, watermark or geographic accuracy claim.
2. A single vivid blue modern step-through scooter, three-quarter front-left view facing left, isolated with actual alpha. Realistic studio product render, fully visible, small contact shadow, no rider, branding, lettering, scenery or watermark.
3. A single white compact four-seat sedan, three-quarter front-left view facing left, isolated with actual alpha. Dark windows, silver wheels, fully visible with margin and small contact shadow; no branding, scenery, text or watermark.
4. A single white seven-seat midsize SUV, three-quarter front-left view facing left, isolated with actual alpha. Dark windows, silver wheels, fully visible with margin and small contact shadow; no branding, scenery, text or watermark.

The installed jimp-compact utility encoded the map at JPEG quality 86 and reduced vehicle thumbnails to 360 px width while preserving alpha. The four consumed assets total approximately 398 KB. Generated originals remain in the image tool output directory.

## Verification

Run lint, typecheck, test:booking, test:web and test:design. Build the web export before SSR tests. tests/booking-browser.cjs uses separately installed Playwright through YMO_PLAYWRIGHT_MODULE and a local SSR preview through YMO_BROWSER_ORIGIN (default http://127.0.0.1:8082). Screenshots go to .expo/booking-browser/.

Browser checks cover 320/390/768/1024/1440 px, dark/light appearance, image loading, console output, navigation visibility, column/stack layout, all fares, Space/arrows, zoom/recenter, address validation/editing, refresh, back, payment/offer dialogs and absence of mutation requests. The home browser check covers draft handoff and return navigation. Native exports validate iOS/Android bundle resolution; installed-device interaction remains unverified.
