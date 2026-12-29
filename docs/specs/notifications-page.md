# Notifications page

- Replace the header inbox modal with `/notifications`, opened from the existing bell on native and web. Preserve unread badge and notification provider identity.
- Hidden navigation destination, not a new primary menu item. The user subsequently removed the title/back/unread-count header and manual refresh. Match the driver inbox with a white background, All/Unread underline tabs, Vietnam-day groups and compact icon/text/time rows. Preserve guest login, empty/error states and existing reminder opt-in as a footer.
- Keep cards borderless and full width on compact screens. Do not reintroduce the driver's modal, since the user requested a full notifications page.
- Remove the push opt-in footer from this page. Add Read All above the tabs, disabled when no unread items or while saving. POST `/api/customer/notifications/read-all` returns 204, updates all owner-scoped unread rows beyond the 50-item list limit, preserves existing read timestamps, is idempotent and requires existing customer authorization. Reload authoritative list/count afterwards; failures keep unread state and show an error. No schema change.
- Show current provider items and read/unread styling; opening an item keeps the existing read API and schedule navigation. Refresh when focused; no new API or push-permission request on page entry.
- Build: add focused component tests, route/screen, wire header and hidden tab registration, remove unused modal inbox. Update browser expectations.
- Verify: `node --experimental-strip-types tests/notifications-page.test.cjs`, existing notification/context tests, `npm run typecheck`, scoped ESLint, browser bell/back/deep-link/mobile checks.
- Keep provider/push registration and shared schedule screens unchanged. No new dependency or backend schema.
