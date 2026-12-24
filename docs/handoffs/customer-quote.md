# Customer fare preview — Phase 05

- Customer preview calls POST /api/customer/quotes/preview using confirmed stops or manual addresses and the selected travel mode. No client distance, price, or fare calculation is authoritative.
- Motorcycle tiers: 0–5 km 5,000 VND/km, remaining distance 10,000 VND/km. Car tiers: 0–5 km 12,000, 5–15 km 15,000, remaining distance 13,000 VND/km. Progressive marginal calculation, rounded once to whole VND by BE. Car4 and Car7 use the same fare and distinct opaque quote IDs. No opening/minimum fare, fee, discount or commission included.
- Request only the chosen mode. Other modes show "Chọn để tính"; Car4/Car7 switch without another provider call. A route without a valid fare keeps its distance/time, but booking confirmation is disabled. Changing stops/mode invalidates a stale price. Expiry disables confirmation; manual retry only.
- BE reads existing active FareRateTiers. In Development only, an entirely empty active tariff set uses the exact owner-approved default; mismatch/unavailable data fails closed. Populate matching active rows before production. No DB write in Phase05.
- The quote ID is opaque, authenticated, time-limited (5 minutes) and is held in component memory, not persisted. Phase06 must authenticate the rider, validate the quote for service/route and expiry on BE, prevent duplicate Trip creation, and use the BE amount. Configure persistent shared Data Protection key storage before production. No booking, payment or Driver mutation is implemented here.
- Map Embed remains a visual preview; its driving depiction is not the authoritative motorcycle route. Native signed-device and live Maps JS pin/reverse gates are deferred under D-043.

Use the web fixture tests and quote unit tests for regressions; provider success must be confirmed separately.
