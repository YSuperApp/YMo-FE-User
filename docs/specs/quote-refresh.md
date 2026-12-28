# Quote lifetime and selection refresh

User-approved policy: 30 minutes (supersedes the earlier 15-minute suggestion). Backend issues quotes with the new expiry; existing quote verification stays unchanged. Previously issued quotes retain their original expiry.

When a user selects a vehicle with an expired fare, keep the selected vehicle and invoke the existing missing-fare refresh. It refreshes missing/expired mode results, skips loading/valid results and shares one DRIVE response for both car services. Valid selections do not request new quotes. Busy/uncertain booking blocks both selection and refresh. Do not silently reuse expired quotes or automatically retry failed booking mutations.

Plan: reproduce selection refresh with a failing component test and verify real backend response expiry through a mocked-routing service test; update backend lifetime and UI copy to 30 minutes; wire expired selection to existing refresh; run focused Node tests, TypeScript, scoped ESLint, backend lifetime tests and browser expiry/selection checks using only local quote fixtures. No schema/dependency changes.

Commands: `dotnet test tests/YMo.Driver.Tests/YMo.Driver.Tests.csproj --no-restore --filter FullyQualifiedName~CustomerQuoteLifetime --verbosity quiet`; `npm run typecheck`; `node --experimental-strip-types --test --experimental-test-isolation=none tests/booking-login-modal.test.cjs tests/quotes.test.cjs tests/vehicle-fares.test.cjs`; `node node_modules/eslint/bin/eslint.js src/features/booking/booking-options.tsx`.
