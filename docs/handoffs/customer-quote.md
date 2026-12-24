# Customer fare preview — Phase 05

- Customer preview calls POST /api/customer/quotes/preview using confirmed stops or manual addresses and the selected travel mode. No client distance, price, or fare calculation is authoritative.
- Revised owner-delegated DEV tariff (24/12): for 0–5 / 5–15 / >15 km, Motorcycle 6,000 / 5,500 / 5,000; Car4 14,000 / 12,000 / 10,000; Car7 16,000 / 14,000 / 12,000 VND/km. Minimum billable distance 2 km (12,000 / 28,000 / 32,000 VND). Progressive marginal calculation, rounded once to whole VND by BE. Car4 and Car7 have separate fares and distinct opaque quote IDs; no additional opening charge, fee, discount or commission.
- Request only the chosen mode. Other modes show "Chọn để tính"; Car4/Car7 switch without another provider call. A route without a valid fare keeps its distance/time, but booking confirmation is disabled. Changing stops/mode invalidates a stale price. Expiry disables confirmation; manual retry only.
- BE reads existing active FareRateTiers. In Development only, an entirely empty active tariff set uses the exact approved default; mismatch/unavailable data fails closed. The explicit DEV initializer adds nine persisted rates and has no public mutation endpoint. Before production configure matching active rows as a separate rollout.
- The quote ID is opaque, authenticated, time-limited (5 minutes) and is held in component memory, not persisted. Phase06 must authenticate the rider, validate the quote for service/route and expiry on BE, prevent duplicate Trip creation, and use the BE amount. Configure persistent shared Data Protection key storage before production. No booking, payment or Driver mutation is implemented here.
- Map Embed remains a visual preview; its driving depiction is not the authoritative motorcycle route. Native signed-device and live Maps JS pin/reverse gates are deferred under D-043.

Use the web fixture tests and quote unit tests for regressions; provider success must be confirmed separately.
