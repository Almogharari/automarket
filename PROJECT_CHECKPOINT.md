# AutoMarket project checkpoint — v4.9.32

## Latest verified development batch — v4.9.32
- Fixed direct media URL privacy: listing photos are public only while their listing is published. Pending-review, needs-changes and paused photos return 404 to anonymous and unrelated viewers.
- The seller account owner and authorized business admins can still preview photos on their own unpublished listings. Deleted listings remain inaccessible, including to their owner.
- Non-public photo responses are marked `private, no-store`; published photo caching remains public.
- Added an HTTP regression test for anonymous, owner, unrelated-account, paused, published and deleted states.
- Validation: `npm test` passed with 185 tests, 0 failures. `npm run validate` passed: doctor 5 pass / 1 expected missing-`.env` warning; UI check passed (3 inline scripts, 193 unique IDs); continuity check passed (12 handoff artifacts); 185 tests passed, 0 failed, 0 skipped. Backup creation and clean-restore verification are the next release gates; Library upload/read-back is separate.


## Verified source of truth
- The durable starting point for this work was the v4.9.30 workspace archive retrieved from the ChatGPT Library on 2026-12-13 and verified against its matching Library SHA-256 sidecar before extraction.
- Starting archive SHA-256: `a9fa6cfc0a6fa5a138fb6bb6eb3b1766054b0ea4e89a73bcf115862f70d5cca4`; ZIP integrity passed before work began.
- Current source tree is v4.9.32, developed from a fresh extraction of that archive. v4.9.29 introduced account-navigation simplification and corrected photo-upload progress/result interpolation.
- v4.9.32 prevents backups from being created from dirty/untracked source trees and verifies that a restored archive has a clean Git working tree matching the manifest commit. It retains clean extraction, manifest/version checks and preview/source byte identity.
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

## v4.9.32 Git-clean backup integrity
- Backup verification checks SHA-256 and ZIP integrity, then extracts into a clean temporary directory.
- The restored archive must contain the matching package/manifest version, the exact Git commit recorded in the manifest, a clean Git worktree, required source/docs/tests, and a byte-identical preview.
- Backup creation refuses to package a dirty or untracked working tree, ensuring the archive corresponds exactly to the recorded commit. All tracked historical previews are included so the extracted Git tree remains clean.
- `npm run backup` now invokes this clean-restore verification automatically.

## v4.9.29 stabilization work
- Kept the three primary account actions visible: “המודעות שלי”, “הודעות מקונים” and “פרופיל המוכר”.
- Grouped sent inquiries, favorites, saved searches, notifications and logout actions in a collapsed secondary account section.
- Fixed the new-listing photo uploader to display real progress counts and accurate success/partial-failure counts rather than literal interpolation placeholders.
- Added tests covering account grouping and dynamic photo upload messages.

## Validation and known limitations
- `npm run validate` is the required release gate; v4.9.32 passes with 184 tests, 0 failures, and one expected missing-`.env` warning. Full results are recorded in `TEST_REPORT.md`.
- No real-device iPhone Safari test, production deployment or external integration test has been performed.
- The `.env` file is intentionally excluded from backups. No external Git remote is configured.
- The v4.9.32 ZIP and SHA-256 are generated after commit. The backup command performs clean extraction and checks manifest/version, Git commit, clean restored Git status, required files and preview/source identity. Library upload/read-back is still required before calling the release a durable cross-chat recovery point.

## Next focus
- Continue with an end-to-end seller listing lifecycle audit only after the v4.9.30 backup is verified. Do not add features until the core browse, publish, edit, review and photo-management journeys are consistent.

## Extended verification — 2026-12-13
- Revalidated the v4.9.32 Library archive against its SHA-256 sidecar before extraction.
- Full validation: doctor 5 pass / 1 expected missing-`.env` warning; UI and continuity checks pass; 184 tests pass, 0 fail, 0 skipped.
- Runtime HTTP smoke: 8/8 pass against an isolated temporary SQLite database, covering health/version, homepage, public search, anonymous auth, protected seller/plan routes, registry status transparency and unknown-route handling.
- Backup and restore: `npm run backup` and `npm run verify-backup` pass; archive SHA-256 `2ab0779d8f2f1de18a2a81652837502dc7864b05c4b9fb18c051cf37c3d51e35`; clean restore, manifest, Git commit/tree and preview/source identity verified.
- Still outstanding: real iPhone Safari and interactive browser E2E, live external integrations and production deployment. These are environment/provider-dependent and are not represented as passed.
- Headless Chromium was attempted at mobile and desktop viewport sizes, but the environment's organization policy intercepted both localhost and `file:` navigation with a blocked-site page. No browser-rendered UI test is claimed; interactive browser E2E and real iPhone Safari remain outstanding.
