# AutoMarket — Project Checkpoint

Last updated: 2026-12-23
Repository: Almogharari/automarket
Default branch: main
Canonical editable source: workspace/
Current verified version: v4.9.69

## Current verified state
- Latest completed development batch: strict input validation for POST /api/me/favorites.
- Missing, null, non-string, blank and oversized listing IDs return HTTP 400 before database lookup.
- HTTP regression tests verify malformed inputs do not create favorite records; missing valid IDs return 404; valid published listings remain favoritable.
- GitHub Actions #295: 229 tests passed, 0 failed, 0 skipped. Doctor 5 passed / 1 expected warning (local .env is intentionally absent); UI check and continuity check passed.
- WebKit workflow #53: PASS — iPhone 13 emulation, Hebrew RTL, 320px viewport, search, desktop layout and no uncaught JavaScript errors.
- Verified backup release: https://github.com/Almogharari/automarket/releases/tag/backup-295-1addccf
- SHA-256: `9187f36fd9bca51d11809255dbb2a4264f219c80a519ed0c605b558244defb9f`.

## Remaining before launch
1. Physical iPhone/Safari acceptance: forms, menus, photo upload, sign-in and cellular network behavior.
2. Production deployment: select hosting provider, domain, persistent volume and production secrets; no deployment has been performed.
3. External services: choose and connect payment, email and SMS providers; in-app notifications already work independently.
4. After required environment/provider access is available, run end-to-end production smoke tests and open the site publicly.

## Product constraints
Focused Israeli vehicle classifieds marketplace, Hebrew RTL and mobile-first; not a CRM. Package limits: private 5 ads/1 user; basic 15/2; advanced 30/5; premium 50/10. Buyer decides suitability. Seller declarations remain distinct from independently verified facts.

## Source and continuity
- GitHub repository `Almogharari/automarket`, branch `main`, directory `workspace/` is the single source of truth.
- Latest successful GitHub Release backup is the durable recovery archive.
- Every meaningful batch must include regression tests, GitHub Actions validation, checkpoint/report updates and a verified backup.
- Local npm installation on the user's Windows machine is not required; GitHub Actions runs Node.js 22+ validation.
