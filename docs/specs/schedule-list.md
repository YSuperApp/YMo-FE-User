# Schedule list

## Goal
Replace the single active-trip schedule screen with the Trips page's width, header, typography and pale blue background. Add counted Sắp tới / Đã hủy tabs and standalone rounded white cards matching the supplied reference.

## Data and behavior
- Server filters authenticated owner's quote-bound trips with ScheduledPickupAt set; immediate bookings never appear.
- Upcoming includes scheduled, searching, assigned and in-progress schedules until terminal completion. Cancelled includes cancelled schedules only. Existing one-active-booking policy is unchanged.
- Count both tabs before pagination. Upcoming sorts by pickup time ascending; cancelled by pickup time descending. Cursor pagination, 20 items per page.
- Cards show pickup time/service, status pill, stops, distance, scheduled local date/time and fare. Selecting a card opens its authoritative detail and retains cancellation support.
- Handle guest, loading, empty, failed, refreshing and pagination states. Refresh on focus and foreground, prevent stale responses after tab/account switches.

## Plan and verification
1. Add owner-scoped schedule-list API/DTO with no schema changes; PostgreSQL tests for ownership, filtering, counts and stable pagination.
2. Add schedule client/model, fetch hook and reference cards; Node contract/render tests.
3. Replace /schedule screen and preserve detail/cancel; run typecheck, focused ESLint, backend tests and browser responsive inspection.

## Commands
- dotnet test tests/YMo.Driver.Tests/YMo.Driver.Tests.csproj --filter FullyQualifiedName~CustomerScheduleList
- node --experimental-strip-types tests/schedule-list.test.cjs
- npm run typecheck
- npm run lint
