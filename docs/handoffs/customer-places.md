# Customer location selection

Shared Places client and fields support autocomplete after350ms, cancellable details, GPS/reverse lookup, and explicit coordinate-only confirmation when reverse lookup fails. Input edits invalidate old coordinates. JourneyDraft stores optional pickupPlace/destinationPlace in memory; no address/coordinate in URL or browser storage. Rendering needs no API configuration; lookup failures retain manual entry.

EditJourneyModal is integrated. HomeBookingCard integration is applied locally over the owner's concurrent uncommitted Home redesign and intentionally excluded from this feature commit. Preserve that UI work; before publishing it, keep onPlaceSelected bindings, clear selected place on text changes, copy only matching selected coordinates, and swap both text and selected place.

Native/SDK Web render actual selected coordinates and fit both stops. Default Web Embed remains a view only and explicitly reports that selected stops cannot be plotted there. No inferred coordinates for example/manual addresses, no fabricated pins or route.

BE endpoints are POST /api/customer/places/autocomplete, /details, /reverse. CustomerPlaces is OFF on Render at this checkpoint, so lookup503 is expected until Google provider acceptance and owner activation. No frontend server key. SDK Web remains opt-in through existing EXPO_PUBLIC_GOOGLE_MAPS_WEB_MODE=sdk; native device acceptance is outstanding.

Verification: node --test tests/places.test.cjs; npm run typecheck; npm run lint. Browser harness tests/places-browser.cjs defaults to /booking modal and synthetic API/GPS fixtures. Set YMO_PLAYWRIGHT_MODULE, YMO_BROWSER_ORIGIN and optionally YMO_BROWSER_MAP_MODE=sdk; set YMO_TEST_HOME_PLACES=true only with Home integration applied. YMO_PLACES_EVIDENCE_DIR sets output location. Passing fixtures is not live Google acceptance.
