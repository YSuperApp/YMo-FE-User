# Booking login prompt

Reference: user's two-column white modal with phone/car/lock illustration, close button, car badge, heading and blue login action. User confirmed **only one “Đăng nhập ngay” action**, no registration action.

Acceptance: guest booking uses this prompt; login closes it then invokes the existing account navigation. Close/Escape/Android Back dismiss without navigation or trip creation. The illustration is decorative; the heading/dialog/controls are accessible. Small screens stack illustration and content, with scrolling on short screens. Existing authenticated confirmation/payment/offer dialogs are unchanged.

Plan: add a dedicated `BookingLoginModal` under `src/features/booking` and an illustrated asset under `assets/booking`; wire only the guest booking branch; add component and integration rendering tests for login/dismiss and guest/authenticated separation; verify TypeScript, scoped ESLint, focused Node tests and desktop/mobile browser layout using read-only quote fixtures. No new dependencies or auth APIs.

Commands: `npm run typecheck`; `node node_modules/eslint/bin/eslint.js src/features/booking/booking-login-modal.tsx src/features/booking/booking-options.tsx src/components/brand/app-icon.tsx`; `node --experimental-strip-types --test --experimental-test-isolation=none tests/booking-login-modal.test.cjs tests/booking-redesign.test.cjs tests/booking.test.cjs`.
