# AutoMarket project checkpoint — v4.9.29

## Verified source of truth
- Current release source is the v4.9.28 workspace archive retrieved from the ChatGPT Library on 2026-12-13 and verified against its matching Library SHA-256 sidecar before extraction.
- The archive SHA-256 was `c5707fd6ded2a442514f8b95dbd9e4a0a48c6aeef0388ef1df9073c1fecd2d66`; ZIP integrity passed before work began.
- This v4.9.29 working tree is a fresh extraction of that archive. The v4.9.28 source was validated before modification: 181 tests passed, 0 failed; continuity check passed; one expected doctor warning reported the intentionally absent `.env` file.
- v4.9.29 changes are limited to account-navigation simplification, correction of photo-upload progress/result interpolation, regression tests and synchronized release documentation/version artifacts.
- Preview is byte-identical to `public/index.html`.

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

## v4.9.29 stabilization work
- Kept the three primary account actions visible: “המודעות שלי”, “הודעות מקונים” and “פרופיל המוכר”.
- Grouped sent inquiries, favorites, saved searches, notifications and logout actions in a collapsed secondary account section.
- Fixed the new-listing photo uploader to display real progress counts and accurate success/partial-failure counts rather than literal interpolation placeholders.
- Added tests covering account grouping and dynamic photo upload messages.

## Validation and known limitations
- `npm run validate` is the required release gate; its exact v4.9.29 result is recorded in `TEST_REPORT.md`.
- No real-device iPhone Safari test, production deployment or external integration test has been performed.
- The `.env` file is intentionally excluded from backups. No external Git remote is configured.
- The v4.9.29 ZIP and SHA-256 are generated after commit, then tested via clean extraction, uploaded to Library, and read back before calling the release a durable cross-chat recovery point.

## Next focus
- Continue with an end-to-end seller listing lifecycle audit only after the v4.9.29 backup is verified. Do not add features until the core browse, publish, edit, review and photo-management journeys are consistent.
