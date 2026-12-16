# AutoMarket — Project Checkpoint

Last verified: 2026-12-16
Repository: https://github.com/Almogharari/automarket
Default branch: main
Visibility: public

## Current verified source
- Complete AutoMarket v4.9.52 workspace is committed under workspace/ (51 project files).
- The source was reconstructed from the verified v4.9.48 workspace archive plus the exact v4.9.52 standalone preview recovered from ChatGPT Library.
- public/index.html and AutoMarket_v4_9_52_preview.html are byte-identical in the workspace.
- Important recovery boundary: backend/server source is the v4.9.48 baseline with release metadata synchronized to 4.9.52. No unobserved backend changes from intermediate versions are claimed.
- Local and GitHub Actions validation both passed: 194 tests, 0 failures, 0 skipped; UI and continuity checks passed. One expected warning: no local .env file is present.

## Latest permanent GitHub backup
- Release: backup-7-5cf89db
- Workspace ZIP: AutoMarket_v4_9_52_workspace.zip
- SHA-256: 117d2a5a0fa765653dabcc21e4aff96cca2a299ae9ad2630fcad9da96dc693f1
- GitHub Actions run: https://github.com/Almogharari/automarket/actions/runs/49590442402
- Release page: https://github.com/Almogharari/automarket/releases/tag/backup-7-5cf89db

## Automatic backup
GitHub main/workspace is the canonical editable source. Every push to main validates the workspace, persists the validated source, creates a versioned ZIP and SHA-256 checksum, and publishes a permanent GitHub Release. A 90-day Actions artifact is also retained. No repeated manual ZIP upload is required.

## Product constraints
Focused Israeli vehicle classifieds marketplace, Hebrew RTL and mobile-first. Not a CRM. Package limits: private 5 ads/1 user; basic 15/2; advanced 30/5; premium 50/10. Buyer decides suitability; seller declarations remain distinct from independently verified facts.

## Remaining unverified
Real-device browser acceptance, iPhone Safari, production deployment, live third-party integrations, and backend changes after v4.9.48.
