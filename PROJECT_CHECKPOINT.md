# AutoMarket — Project Checkpoint

Last verified: 2026-12-16
Repository: https://github.com/Almogharari/automarket
Default branch: main
Visibility: public

## Current verified source
- Complete AutoMarket v4.9.53 workspace is committed under workspace/.
- GitHub main/workspace is the canonical editable source; ChatGPT Library copies are secondary.
- The v4.9.53 source includes the verified price-reduction discovery update; see workspace/PROJECT_CHECKPOINT.md for recovery boundaries.
- The standalone preview and public UI source are checked by the continuity validation.
- Important recovery boundary: Backend recovery boundaries and unverified intermediate changes are documented in workspace/PROJECT_CHECKPOINT.md.
- GitHub Actions validation: 199 tests passed, 0 failures, 0 skipped; UI and continuity checks passed. One expected warning: no local .env file is present.

## Automatic backup
- Every push to main runs the GitHub Actions backup workflow; an additional daily backup at 03:17 UTC is enabled.
- The workflow validates workspace/, runs backup creation and clean-restore verification, persists the validated source to main/workspace/, and publishes a permanent GitHub Release with ZIP and SHA-256 assets.
- No repeated manual ZIP upload is required.
- Latest verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-35-8ee2d65
- Workflow history: https://github.com/Almogharari/automarket/actions

## Product constraints
Focused Israeli vehicle classifieds marketplace, Hebrew RTL and mobile-first. Not a CRM. Package limits: private 5 ads/1 user; basic 15/2; advanced 30/5; premium 50/10. Buyer decides suitability; seller declarations remain distinct from independently verified facts.

## Remaining unverified
Real-device browser acceptance, iPhone Safari, production deployment, live third-party integrations, and backend changes after v4.9.48.


## v4.9.54 — Government market-price reference
- Added a transparent link to the Ministry of Transport's public used-car price reference from the vehicle lookup area.
- No automatic price value is presented until a documented, permitted data interface is verified.
- Validation pending GitHub Actions.
