# AutoMarket — Project Checkpoint

Last verified: 2026-12-16
Repository: https://github.com/Almogharari/automarket
Default branch: main
Visibility: public

## Current verified source
- Complete AutoMarket v4.9.52 workspace is committed under workspace/ (51 project files).
- GitHub main/workspace is the canonical editable source; ChatGPT Library copies are secondary.
- The source was reconstructed from the verified v4.9.48 workspace archive plus the exact v4.9.52 standalone preview recovered from ChatGPT Library.
- public/index.html and AutoMarket_v4_9_52_preview.html are byte-identical in the workspace.
- Important recovery boundary: backend/server source is the v4.9.48 baseline with release metadata synchronized to 4.9.52. No unobserved backend changes from intermediate versions are claimed.
- GitHub Actions validation: 194 tests passed, 0 failures, 0 skipped; UI and continuity checks passed. One expected warning: no local .env file is present.

## Automatic backup
- Every push to main runs the GitHub Actions backup workflow.
- The workflow validates workspace/, runs backup creation and clean-restore verification, persists the validated source to main/workspace/, and publishes a permanent GitHub Release with ZIP and SHA-256 assets.
- No repeated manual ZIP upload is required.
- Latest permanent backup: see https://github.com/Almogharari/automarket/releases
- Workflow history: https://github.com/Almogharari/automarket/actions

## Product constraints
Focused Israeli vehicle classifieds marketplace, Hebrew RTL and mobile-first. Not a CRM. Package limits: private 5 ads/1 user; basic 15/2; advanced 30/5; premium 50/10. Buyer decides suitability; seller declarations remain distinct from independently verified facts.

## Remaining unverified
Real-device browser acceptance, iPhone Safari, production deployment, live third-party integrations, and backend changes after v4.9.48.
