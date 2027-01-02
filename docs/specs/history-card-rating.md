# History card rating shortcut

- Show a small “Đánh giá” button only on completed history cards, right-aligned on the full-width distance/payment row.
- Show a popup on tablet/desktop and a dedicated page with a back button below the tablet breakpoint, from both the list and trip detail. Hide navigation chrome on the small-screen page.
- Load authoritative trip detail first. Show stars and optional comments even when submission is unavailable, with an explanation and disabled submit. Existing reviews are read-only.
- Preserve existing card navigation, backend eligibility and rating submission behavior. No dependencies or API changes.
- Saved reviews show a centered green confirmation icon, thank-you copy and gold stars, plus a separate comment panel when supplied. The same presentation applies to popup, mobile page and receipt.
- Trip history detail shows saved stars, satisfaction label and full comment inline, without opening the rating popup/page. All rating displays and star-selection labels use the shared `RATING_LABELS` mapping.
- When no review exists, history detail shows an explicit “Đánh giá” button that opens the shared responsive rating experience. Opening remains available when submission is unavailable; the form explains why and keeps submission disabled.

Implementation: the shared `HistoryTripRating` experience reads detail through `createHistoryClient` or receives loaded detail. It reuses `TripRatingCard`, safe area, keyboard and navigation chrome conventions. Default receipt behavior remains unchanged.

Validation: existing history tests, browser fixtures at 320/390/1024/1440px, `npm run lint`, `npm run typecheck`. Check completed-only visibility, right alignment, modal opening, submit/reopen, unavailable state and unchanged card navigation.
