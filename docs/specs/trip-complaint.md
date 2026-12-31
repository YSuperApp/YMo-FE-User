# Trip complaint presentation

## Objective and acceptance
- Trip history support uses the same form/modal/page and floating dropdown as complaints, with assistance-specific wording and topics: booking changes/cancellation, pickup/drop-off, driver contact, payment, receipt, lost belongings, app usage and other help. Both flows now submit through the authenticated customer service request API.
- Match the provided reference: illustrated pale blue header, required topic dropdown, required message, cancel/send actions, and concise submission feedback.
- Topic options float in the existing anchored overlay host, above form fields. Opening the dropdown must not move fields or resize the popup/page.
- Eight complaint topics and 1,000-character message validation. POST multipart to `/api/customer/service-requests`, preserving selected type/topic and current trip ID. Show success only after a validated receipt, including matching attachment count. Freeze the payload and reuse the same request ID after uncertain network/timeout failures.
- Below the existing tablet breakpoint, display a separate full-page component with safe areas, keyboard scrolling and back navigation to the selected trip. Larger screens use a centered accessible modal.
- Attachments: JPG/PNG/MP4, 10 MB each, up to 3. Send actual bytes with FormData; web File and native local-URI adapters share the contract. Keep files/text on failure. Scope local submission state to the authenticated identity. Do not persist private drafts in localStorage.

## Structure and conventions
Expo SDK 58 / React Native / TypeScript. Components and pure model live under `src/features/support/`; entry remains `history-trip-detail.tsx`. Reuse AppIcon, ThemedText, safe areas and existing overlay primitives. No navigation or API contract changes required for the presentation.

## Ordered tasks
1. Test and implement topic mapping/message and attachment validation in `complaint-model.ts`.
2. Implement the shared complaint form and desktop/modal/mobile page containers; connect the existing trip action.
3. Verify topic selection, required fields, successful submit, retry, closing, and responsive widths; document final limitations.

## Commands and verification
`npm run typecheck`
`npm exec -- eslint src/features/support src/features/history/history-trip-detail.tsx --max-warnings=0`
`node --experimental-strip-types --test --experimental-test-isolation=none tests/complaint.test.cjs tests/support.test.cjs tests/history.test.cjs`
Use focused browser fixtures, no real submissions. Preserve other working changes and never log credentials. No schema/dependency changes for presentation; attachment work is a separate dependent increment.
