# API client foundation — Task 01-004

## Setup and ownership

Copy .env.example to .env.local for local work. EXPO_PUBLIC_API_BASE_URL is the public backend origin (HTTPS, no path/query/credentials), not a secret. Set the same variable in the Vercel dev deployment environment before a feature uses the client, and rebuild after changing it. Expo embeds a static process.env.EXPO_PUBLIC_API_BASE_URL reference into the bundle. Missing/invalid config fails when creating a client, not at application import/startup. Local HTTP is allowed only for loopback outside production. Never place tokens or signing material in public env variables.

Create a client with createAppApiClient from src/services/api, per authenticated session or SSR request. There is no global client/cache shared between SSR users. Session integration in Phase 02 owns token lifecycle, aborting in-flight requests and clearCache on logout/revoke/identity change; an optional getAccessToken callback reads current memory state at request time. No token storage, refresh, login or Driver auth is implemented here. Existing health service readBackendHealth uses only GET /health and validates exact Healthy text; it does not imply Customer APIs exist.

## Contract

request(path, { decode, method?, body?, responseType?, signal?, cacheTtlMs? }) returns a Promise of the decoder result. Paths stay on the configured origin. decode must be synchronous and validate unknown input; malformed JSON or thrown validation maps to invalid-response. JSON is default; text is explicit; HTTP 204 is decoded as undefined. Future service modules define concrete DTOs/decoders at their integration phases. HTTP status errors are distinct from transport errors. ApiError exposes safe kind/status/message only; it never exposes response body, raw exception, full URL or token. Backend-specific field errors can be added when Customer contracts exist.

| Error kind | Meaning |
|---|---|
| configuration | Missing/unsafe origin or invalid request options |
| http | Non-2xx status, including 401/403; no automatic auth refresh |
| network | Fetch failure, redirect rejection or body I/O failure; browser CORS can appear here |
| timeout | Whole request exceeded its deadline |
| cancelled | Caller stopped request |
| invalid-response | JSON or decoder rejected data |

Default deadline is 12 seconds, configurable 1–60000ms per client. It includes token-provider waiting, fetch, body read and retry delay. Caller abort is supported even when transport ignores cancellation. SDK58 global fetch is used on web/native; credentials are omitted, redirects rejected and HTTP cache disabled. No no-cors/proxy bypass.

Default retry: at most one retry for GET fetch failures or 408/429/502/503/504, within the original deadline. Maximum configured retries is two; default exponential waits 250/500ms. Respect Retry-After up to 5 seconds; decline automatic retry above this limit. Do not retry mutations, 400/401/403/409/422, decoding failures or deadline expiration. Mutation timeout/network failure means the server outcome may be unknown: booking/payment must recover via their authoritative APIs/idempotency in later phases.

## Cache and lifecycle

Public memory cache is opt-in via cacheTtlMs, GET-only, max 60 seconds, 32 entries, at most 256000 text characters per cached response. It is bypassed entirely whenever a token provider is configured, even if it currently returns null. Server private/no-store/no-cache responses are not cached. Cache keys separate response content types. Text is decoded afresh, preventing shared mutable result objects. Shorter caller TTL is respected. There is no persistent/offline/stale fallback and no in-flight deduplication. Failures are not cached. Mutations clear before/after attempts; 401 and explicit clearCache invalidate entries and generation-check older in-flight reads. Do not opt quote/trip/payment/session into this public cache.

## Verification and remaining environment work

npm run test:api runs focused unit cases plus a real ephemeral HTTP server (not production mutations) covering status/parse/decode, timeout/cancel, retry/Retry-After, cookie omission, redirect rejection, public cache/expiry/session separation/invalidation and health decoding. Run lint/typecheck, web export/HTTP tests and Android/iOS exports for universal compatibility.

The shared client has called real Render GET /health successfully from Node. This is not browser CORS proof. Current probes: FE-origin protected API returns 403 without Access-Control-Allow-Origin; health returns 200 but no CORS allow header. Browser integration requires adding the exact FE origin to the existing Render Cors:AllowedOrigins configuration while retaining all Driver origins; coordinate approval before any change. No BE/shared/Driver source change is necessary. The website does not call Customer endpoints or show fabricated connection/booking success.

References: [Expo env embedding](https://docs.expo.dev/guides/environment-variables/), [SDK58 global fetch](https://docs.expo.dev/versions/v58.0.0/sdk/expo/#expofetch-api). Native networking/device UAT remains Phase 11; bundle exports alone do not prove OS behavior.

The local-only browser harness can be started with SMOKE_API_ORIGIN set to the public DEV backend and node tests/api-browser-smoke.cjs; it listens only on 127.0.0.1:18086 and is never an Expo route. Since no Customer screen consumes the module yet, native compatibility checks also export src/services/api/index.ts directly with expo export:embed (platform android/ios, --bytecode) and inspect the source maps.
