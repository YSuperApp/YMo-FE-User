# Booking incident — confirmed endpoints, fare validation and foreground GPS
Date: 2026-12-25. Scope: YMo User FE only (Web and shared native code).

## Incident
The owner's screenshot showed an approximately 20.7 km Google Embed driving preview between FPT University and Ton Duc Thang University in HCMC, but the selected motorcycle quote displayed 1,635.4 km / 36h42 and 8,187,080 VND. Before this patch raw manually typed names could reach both providers independently. The screenshot does not prove which alternate campus was resolved. A second screenshot showed a coarse-GPS warning after entering text.

## Contract
- Treat typed text as a search query. Only valid selected Places details, explicit map coordinates or sufficiently accurate foreground GPS establish a stop. Both ends must be confirmed. Preserve old persisted raw drafts for editing, never for fare/booking.
- Embed and quote preview use precisely the same confirmed coordinate pair for both services. A selected place ID remains metadata; neither a display label nor reverse-geocoded nearby POI may silently change coordinates.
- Decode the authoritative server path and reject an endpoint more than 1 km from its confirmed coordinate, or grossly inconsistent reported distance vs path geometry. This is a generous sanity check, not a fare estimator or a fixed maximum distance. A rejected mode exposes neither its distance nor quotes; valid other mode is independent.
- Request high-accuracy GPS in foreground and, if coarse, try once more under one 15-second limit. Reject unknown or >100 m accuracy. Display the reported uncertainty and allow retry/alternative confirmation; clear stale warning on text or selection change. Actual GPS availability/accuracy depends on the device.
- Retain owner-approved Web Embed/key and the server-authoritative tariff; do not change billing settings, keys, BE, dispatch, Driver or tariff data. Embed is still a driving-only preview. If Places/SDK/GPS cannot confirm a stop, fail closed rather than produce a fabricated fare. Real provider availability remains a separate acceptance gate.

## Test gate
- PASS: lint, TypeScript check, 117/117 Node tests. Regression fixtures include original 1,635,400 m mismatch, wrong-endpoint and legitimate long route.
- PASS: Expo Web export using synthetic provider config (no real credentials). Browser test files parse via node --check.
- BLOCKED: browser regression not executed; the environment has no usable Chromium executable. New mocked tests/booking-confirmed-stops-browser.cjs covers 390/1440 px, coarse GPS, required confirmed stops, same coordinate pair, invalid-route suppression. Existing impacted browser fixtures updated to choose actual synthetic Places results; live harness remains explicit opt-in. Do not infer a real UI, live quote or native-device pass from unit tests.
- Google Cloud Billing Support case has been submitted separately for owner review. No payment or change to billing, configuration or keys made. No live map calls or real trips in this patch's verification.
- Before merging to dev, execute synthetic browser scenarios, including the new incident regression, and then perform a bounded live DEV smoke only with the owner's approval. Verify the correct HCMC campus and both travel modes' returned coordinates/quotes; confirm no provider error or real booking mutation.
