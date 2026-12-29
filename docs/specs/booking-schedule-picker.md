# Booking schedule picker

## Objective
- After selecting a pickup time, show a blue “Lịch đặt xe” card inside BookingOptions with “Thời gian đón”, the formatted time, and a red trash-icon “Hủy lịch” button. Cancel clears the selection and restores immediate booking.
- Compact popup matching the supplied reference: illustrated blue header, date/time buttons, note and confirmation action. No today/tomorrow shortcuts.
- No text inputs. One compact floating popup opens 5px beneath its field: a 248px month calendar or 176px scrollable hour/minute columns. Opening it must not move content or resize the main dialog.
- Rename the booking page heading and navigation title to “Đặt xe”.
- Place an accessible calendar icon button left of the immediate booking button in one row.
- Open a date/time picker, reject invalid or past local times, and allow editing/removing the selection.
- Preserve immediate booking behavior. Selected time is forwarded only after explicit confirmation; saved schedules/reminders/activation now use the backend described in YMo-BE/docs/specs/customer-scheduled-bookings.md.

## Implementation plan
1. Update the page and navigation titles and their existing browser expectations.
2. Add a focused date/time modal using existing DetailModal and theme conventions; no dependencies.
3. Wire selection into BookingOptions, display the chosen time, and confirm either immediate booking or a server-persisted scheduled booking.
4. Verify validation tests, booking tests, lint, typecheck, and browser layout when available.

## Structure and conventions
Components/model: src/features/booking/booking-schedule-*.
Tests: tests/booking-schedule.test.cjs (Node test runner, TypeScript transpilation).
Use existing AppIcon, ThemedText, Pressable, and StyleSheet patterns.

## Commands
- node --test tests/booking-schedule.test.cjs tests/booking.test.cjs tests/booking-redesign.test.cjs
- npm run lint
- npm run typecheck

## Boundaries
The original picker increment was UI-only. The user subsequently authorized backend scheduling, notifications and automatic dispatch. Current backend scope and configuration are documented in YMo-BE/docs/handoffs/customer-scheduled-bookings.md.
