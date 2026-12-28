# Booking confirmation popup

- Authenticated booking uses `BookingConfirmModal`; guest booking retains `BookingLoginModal`. `BookingOptions` receives the current journey explicitly from the screen.
- Reference layout: car illustration, heading, pickup/destination, route metrics and vehicle, highlighted fare, existing payment dialog, cancel/confirm footer. Actual route/quote data only. Two columns at 768px; stacked mobile content scrolls while actions remain visible. Short mobile screens omit decorative art.
- Only explicit confirmation invokes the existing booking handler. Missing/expired quotes and disabled submissions are blocked, including an expiry check at click time. Cancel, Close and Escape dismiss.
- Generated transparent illustration: `assets/booking/booking-confirm.png`. Scoped web backdrop/action styles live in `src/global.css`.
- Verified TypeScript, scoped ESLint, diff checks and 56 focused booking/quote/route/GPS/place tests. Browser inspected 1440x900, 390x844 and 320x600 using synthetic local session/quotes; no horizontal overflow and actions remain inside the viewport. Escape dismissed. Fixture recorded zero trip writes; no real booking submitted.
