# AutoMarket project checkpoint — v4.9.32

## Latest verified development batch — v4.9.33
- Completed an HTTP authorization audit for seller listing and image APIs.
- Added `test/listing-authorization.test.mjs` covering seller inventory reads, listing edits/deletion/status changes, photo upload/order/removal, direct private media access, owner/admin/sales roles, unrelated businesses and listing quota isolation.
- Results: owner/admin can manage only their own business inventory; sales members cannot access listing-management or unpublished media; unrelated sellers cannot read, edit, delete, reorder or upload to another seller's listings; deleted-listing media remains inaccessible.
- No authorization defect was reproduced in the tested routes. The change adds durable regression coverage and does not alter product behavior.
- Full `npm run validate`: pending final release gate; exact results are recorded in `TEST_REPORT.md`.
- Browser/device, production deployment, external provider and live database tests remain unperformed.


## Verified source of truth
- The durable source baseline verified at the start of the v4.9.32 recovery work was the v4.9.31 workspace archive retrieved from the ChatGPT Library and verified against its matching SHA-256 sidecar before extraction.
- Starting archive SHA-256: `a9fa6cfc0a6fa5a138fb6bb6eb3b1766054b0ea4e89a73bcf115862f70d5cca4`; ZIP integrity passed before work began.
- Current source tree is v4.9.33, continued from the verified v4.9.32 working tree; the v4.9.31 Library archive was independently checksum-verified as the durable baseline during this session.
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
- The v4.9.32 ZIP and SHA-256 were generated after commit and subsequently uploaded to the Library. On 2026-12-13, the Library ZIP and sidecar were materialized again; SHA-256 `4e723c0d38a93485dcb9988716ca9f3005f63f46417bb8e049a81c9f4f47042f` matched and ZIP integrity passed. v4.9.32 is therefore the last read-back-verified durable Library recovery point before v4.9.33.

## Next focus
- After the v4.9.33 archive passes Library upload/read-back, continue with real-browser/mobile acceptance and production readiness gates. Do not add features until the core browse, publish, edit, review and photo-management journeys are consistent.

## Extended verification — 2026-12-13
- Revalidated the v4.9.32 Library archive and SHA-256 sidecar by materializing both from Library; the sidecar matched the archive bytes and ZIP integrity passed.
- Full validation: doctor 5 pass / 1 expected missing-`.env` warning; UI and continuity checks pass; 184 tests pass, 0 fail, 0 skipped.
- Runtime HTTP smoke: 8/8 pass against an isolated temporary SQLite database, covering health/version, homepage, public search, anonymous auth, protected seller/plan routes, registry status transparency and unknown-route handling.
- Backup and restore: `npm run backup` and `npm run verify-backup` pass; archive SHA-256 `2ab0779d8f2f1de18a2a81652837502dc7864b05c4b9fb18c051cf37c3d51e35`; clean restore, manifest, Git commit/tree and preview/source identity verified.
- Still outstanding: real iPhone Safari and interactive browser E2E, live external integrations and production deployment. These are environment/provider-dependent and are not represented as passed.
- Headless Chromium was attempted at mobile and desktop viewport sizes, but the environment's organization policy intercepted both localhost and `file:` navigation with a blocked-site page. No browser-rendered UI test is claimed; interactive browser E2E and real iPhone Safari remain outstanding.
