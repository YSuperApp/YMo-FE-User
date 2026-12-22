# Reference homepage redesign

The shared Expo homepage follows the supplied desktop/mobile references: blue city hero, vehicle selector, pickup/destination fields, swap action, booking preview, promotion carousel and desktop benefit cards. Header and native/web tabs use the same route metadata. Existing /explore remains directly reachable through the service link. History, scheduling and wallet show unavailable states; account hosts the existing session panel.

No booking, geolocation, map, pricing or payment API was introduced. The home form now opens /booking, passing addresses and the vehicle through the in-memory BookingProvider. Confirmation displays reference fares from the supplied design and clearly labels them as non-binding; the final action explains service availability without submitting a booking. Notification and promotion dialogs explain their current state. See BOOKING.md.

## Assets

Generated/edited with the built-in image_gen tool using the supplied references. Final project paths:

- assets/brand/ymo-logo-transparent.png: extract the supplied full YMo logo to true alpha, retaining the pin, blue/cyan road mark, lettering and “Move Your Way.” slogan.
- assets/brand/ymo-city-hero.jpg: sunny Vietnamese riverfront city, modern skyline and curving green boulevard, with space for the blue headline treatment; no embedded text or UI.
- assets/brand/ymo-promotion.jpg: white sedan, blue scooter and blue gift with orange bow on a pale blue city background; no embedded text or UI.

The two generated banner PNGs were encoded to JPEG at quality 86 using the already installed jimp-compact package, reducing their total size to about 710 KB. Generated source files remain in the tool's image output directory. The original square logo files are preserved for app icons and their existing integrity check.

## Verification

Run lint, typecheck, test:design, build:web and test:web. Export iOS/Android bundles for module-resolution validation. Bundle exports do not replace testing installed apps on physical devices.

tests/home-browser.cjs checks exported SSR pages at 320, 390, 820 and 1200 px, light/dark appearance, overflow, booking width, validation, address swapping, vehicle selection, confirmation, disabled submission, carousel, notifications and direct navigation. It uses separately installed Playwright through YMO_PLAYWRIGHT_MODULE, following the existing browser-test convention. Set YMO_BROWSER_ORIGIN to the local SSR preview URL (default http://127.0.0.1:8082). Screenshots are saved under .expo/home-browser/.

The existing opt-in session browser UAT now starts at /account. Real backend credential/expiry UAT is separate from this visual change.
