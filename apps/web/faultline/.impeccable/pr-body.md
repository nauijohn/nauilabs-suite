## Faultline

Faultline is a browser-only distributed-systems exhibit. Visitors can crash, slow, or flood a live five-service shop, then change retries, circuit breakers, caching, and replica capacity to see the consequences. The 90-second Black Friday challenge shows how completion, p95 latency, and mitigation cost contribute to the score. Visitors can share a plain-text result with a canonical scenario link.

[Design record and screenshots](https://github.com/nauijohn/nauilabs-suite/blob/feat/faultline/apps/web/faultline/DESIGN.md)

## Verification

- Affected Nx lint, test, build, and typecheck passed across 14 projects with the Nx cache disabled. All 67 Faultline tests passed. A separate backend run passed 174 tests and typecheck.
- Chromium completed the full 90-second desktop and phone challenges, restored Payments and Queue after their scheduled incidents, and exercised the selectable share fallback. Browser checks covered keyboard selection, pause and recovery, injected load, reduced motion, unavailable canvas, off-screen drawing, and no plaque overlap at widths from 320px to 1440px.
- Production preview passed break/fix and a clock-advanced challenge, loaded bundled fonts from the app, and retained direction marker `171a2270`. Native share and clipboard branches were exercised through adapter tests.
- The Impeccable detector returned zero findings. The independent finish reviewer confirmed all four reported issues resolved.
