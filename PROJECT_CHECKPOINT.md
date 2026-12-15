# AutoMarket — Project Checkpoint

Last verified: 2026-12-15
Repository: https://github.com/Almogharari/automarket
Default branch: main
Visibility: public

## Current verified recovery
- The complete v4.9.48 workspace ZIP is preserved in this repository.
- The exact v4.9.52 standalone UI preview was recovered from ChatGPT Library and is stored in this repository.
- scripts/recover-v4-9-52.mjs overlays that UI on the v4.9.48 workspace, synchronizes version metadata and tests, and prepares a clean v4.9.52 workspace.
- Local validation of the reconstructed workspace passed: 194 tests, 0 failures, 0 skipped; UI and continuity checks passed. One expected warning is the absence of a local .env file.
- Important boundary: backend/server source remains the v4.9.48 baseline. No intermediate backend changes from v4.9.49–v4.9.52 are claimed.

## Automatic backup
Every push to main runs GitHub Actions. It reconstructs the full workspace, runs validation and backup verification, then publishes a permanent GitHub Release with the workspace ZIP and SHA-256 checksum. A 90-day Actions artifact is also retained. No repeated manual ZIP upload is required.

## Product constraints
Focused Israeli vehicle classifieds marketplace, Hebrew RTL and mobile-first. Not a CRM. Package limits: private 5 ads/1 user; basic 15/2; advanced 30/5; premium 50/10. Buyer decides suitability; seller declarations remain distinct from independently verified facts.

## Remaining unverified
Real-device browser acceptance, iPhone Safari, production deployment, live third-party integrations, and backend changes after v4.9.48.
