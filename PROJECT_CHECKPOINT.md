# AutoMarket project checkpoint — v4.9.30

## Verified source of truth
- The durable starting point for this work was the v4.9.28 workspace archive retrieved from the ChatGPT Library on 2026-12-13 and verified against its matching Library SHA-256 sidecar before extraction.
- Starting archive SHA-256: `c5707fd6ded2a442514f8b95dbd9e4a0a48c6aeef0388ef1df9073c1fecd2d66`; ZIP integrity passed before work began.
- Current source tree is v4.9.30, developed from a fresh extraction of that archive. v4.9.29 introduced account-navigation simplification and corrected photo-upload progress/result interpolation.
- v4.9.30 strengthens backup verification with clean extraction, manifest/version checks, Git commit identity and preview/source byte identity.
- Current preview is byte-identical to `public/index.html`.

## Product direction and constraints
- Focused Israeli vehicle classifieds marketplace; not a CRM.
- Main journeys: browse/search/compare vehicles, inspect listing details, contact seller, publish a listing, and manage the seller's own listings.
- Keep the seller account simple: listings, buyer messages, seller profile, business details and basic package-limited user seats.
- Secondary buyer/account utilities remain available but are grouped under a collapsed “עוד באזור האישי” section.
- No employee workflows, inquiry assignment, seller task queues, CRM dashboards or performance metrics in the seller-facing UI.
- Buyer decides whether a vehicle suits them; do not score or judge the buyer's choice.
- Clearly distinguish seller declarations from independently verified facts. Do not imply external verification without a working integration.
- Reference-price comparisons based on AutoMarket listings must be labeled as asking prices, never completed sale prices.
- Package limits: private 5 listings/1 user; basic 15/2; advanced 30/5; premium 50/10.
- Hebrew RTL and mobile-first presentation; keep the personal area easy to find near the top.

## v4.9.30 recovery hardening
- Backup verification now checks SHA-256 and ZIP integrity, then extracts into a clean temporary directory.
- The restored archive must contain the matching package/manifest version, the exact Git commit recorded in the manifest, required source/docs/tests, and a byte-identical preview.
- `npm run backup` now invokes this clean-restore verification automatically.

## v4.9.29 stabilization work
- Kept the three primary account actions visible: “המודעות שלי”, “הודעות מקונים” and “פרופיל המוכר”.
- Grouped sent inquiries, favorites, saved searches, notifications and logout actions in a collapsed secondary account section.
- Fixed the new-listing photo uploader to display real progress counts and accurate success/partial-failure counts rather than literal interpolation placeholders.
- Added tests covering account grouping and dynamic photo upload messages.

## Validation and known limitations
- `npm run validate` is the required release gate; v4.9.30 passes with 184 tests, 0 failures, and one expected missing-`.env` warning. Full results are recorded in `TEST_REPORT.md`.
- No real-device iPhone Safari test, production deployment or external integration test has been performed.
- The `.env` file is intentionally excluded from backups. No external Git remote is configured.
- The v4.9.30 ZIP and SHA-256 are generated after commit. The backup command performs clean extraction and checks manifest/version, Git commit, required files and preview/source identity. Library upload/read-back is still required before calling the release a durable cross-chat recovery point.

## Next focus
- Continue with an end-to-end seller listing lifecycle audit only after the v4.9.29 backup is verified. Do not add features until the core browse, publish, edit, review and photo-management journeys are consistent.
