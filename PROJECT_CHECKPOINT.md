# AutoMarket — Project Checkpoint

Last updated: 2026-12-17
Repository: Almogharari/automarket
Default branch: main
Canonical editable source: workspace/

## Current development state
- Development version: v4.9.57.
- Latest feature: buyers can save current search filters from the search toolbar or directly from the no-results panel; signed-out buyers are directed to login.
- The existing saved-search API enforces account ownership, validated filter fields, and a maximum of 20 saved searches per account.
- Regression assertions cover both save entry points and the login handoff.
- Latest fully verified release before this change: v4.9.56, 204 tests passed, 0 failed, 0 skipped; continuity, preview identity, backup ZIP and clean restore passed.
- v4.9.57 validation is pending the current GitHub Actions run. Do not treat it as verified until that run succeeds.

## Product constraints
Focused Israeli vehicle classifieds marketplace, Hebrew RTL and mobile-first; not a CRM. Package limits: private 5 ads/1 user; basic 15/2; advanced 30/5; premium 50/10. Buyer decides suitability. Seller declarations remain distinct from independently verified facts.

## Automated validation and backup
- Every push to main triggers validation and backup.
- Successful workflow validates source, runs tests, creates and verifies a versioned ZIP and SHA-256, persists the workspace, and publishes a permanent GitHub Release.
- No manual ZIP upload is required.
- Latest verified backup before v4.9.57: https://github.com/Almogharari/automarket/releases/tag/backup-91-73b19f1

## Remaining unverified
Real-device browser acceptance, iPhone Safari, production deployment and live third-party integrations.
