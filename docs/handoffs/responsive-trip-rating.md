# Responsive trip rating

- `HistoryTripRating` is shared by history cards and trip detail. Below 768px it renders an in-app page with a back button, safe area, keyboard handling and Android back handling; otherwise it uses `DetailModal`.
- History hides navigation chrome while the mobile rating page is open. Back returns to the originating list/detail without resetting history filters.
- `TripRatingCard` supports standalone form styling and an optional unavailable message. Stars/comments remain editable when rating is unavailable; submission still requires the existing authenticated `canRate` state. Receipt behavior is unchanged.
- Detail can pass loaded trip data and receive `onSaved`; card entry fetches authoritative history detail with cancellation and retry support.
- Saved reviews appear directly in trip detail with stars, a shared satisfaction label and the full comment. Unrated trips show an explicit button opening the shared form. All rating labels use `RATING_LABELS`.
- Saved confirmation uses a green icon, thank-you copy, gold stars and a separate comment panel; no numeric fraction is displayed.
- Backend commit `b055cde` defaults ratings to enabled; real submission still requires the rating migration and an owned, completed, paid trip. Existing deployment overrides may disable new submissions. Opening the form remains available when submission is unavailable.

Verification: TypeScript, ESLint on changed source/tests, 10 history tests passed. Chrome DevTools with intercepted synthetic APIs verified desktop submission, mobile 320px submission/back/read-only reopen, entry from trip detail, unavailable form/disabled submit, no horizontal overflow and no console errors. Browser regression fixtures were updated; full Playwright scripts were not run in this session.
