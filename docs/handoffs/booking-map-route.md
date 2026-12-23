# Booking web route preview

Bug: confirmation map ignored the selected journey in Embed mode (static HCM iframe); SDK mode only drew markers. `journeyMapRoute` now prefers matching selected coordinates and falls back to actual manually entered addresses. Example journeys never request directions. BookingMap passes a stable route object and displays route loading/failure states.

Embed builds the official `/maps/embed/v1/directions` URL, remounting when endpoints change. Missing browser key produces an explicit configuration state rather than a misleading city map. SDK uses `importLibrary('routes')`, `Route.computeRoutes` and `createPolylines`, fits the full path and removes old overlays. Disposed/late responses cannot replace a newer route. Google routing is bounded to 20 seconds. These are driving route previews, not pricing or vehicle-specific authoritative navigation. Native route drawing unchanged.

Verified 23 maps/places/booking tests, TypeScript and ESLint on changed source files; web export generated. Initial live request was rejected by Google. After the owner enabled Maps Embed API, a fresh browser form flow displayed the real blue FPT HCM ? T?n ??c Th?ng HCM route with resolved endpoints, distance and estimated time. Never copy the backend Dispatch key to the frontend. No Cloud/billing changes or deployment in this task. Existing .env, deleted .env.example and package-lock edits were left untouched.

Sources: https://developers.google.com/maps/documentation/embed/embedding-map and https://developers.google.com/maps/documentation/javascript/routes/get-a-route .

## Refresh regression
User screenshot revealed the second cause: `BookingProvider` held draft only in React state, while BookingScreen replaced a missing draft with ExampleJourney. Reproduced by refreshing the real FPT/Tôn Đức Thắng booking; the sample journey and static city map returned.

`createBookingStore` now synchronously persists validated draft changes in tab sessionStorage and restores client state via useSyncExternalStore with a stable empty SSR snapshot. Drafts expire 30 minutes after the last edit; example/malformed/expired data is removed; blocked storage falls back to memory. Native remains in-memory. BookingScreen waits for hydration, then shows an empty-state action if no real journey exists, never sample endpoints/fares.

Verified 27 maps/places/booking tests plus TypeScript and ESLint on changed source. Real browser: direct `/booking` without draft shows the empty state; selecting FPT HCM → Tôn Đức Thắng HCM and car4 then refreshing preserves both endpoints, checked vehicle and the actual blue route. Updated primary booking browser regression to assert refresh preservation rather than sample reset.
