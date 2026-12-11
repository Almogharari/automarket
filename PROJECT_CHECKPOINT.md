## Latest checkpoint — v4.9.19 (development batch)

- Seller account UI now presents buyer inquiries as a simple message inbox with vehicle context and direct phone/WhatsApp contact actions.
- Removed seller-facing CRM UI: inquiry metrics, statuses, priorities, private notes, follow-up dates, assignment controls, bulk updates, team inventory dashboards, action recommendations and task creation. Legacy backend endpoints remain in place for compatibility but are no longer exposed by the seller interface.
- Business user management is limited in the interface to seat usage, invite link creation/copy, member list/removal and pending invitation cancellation.
- Package comparison now states the included user capacity: private 1, basic 2, advanced 5, premium 10; listing quotas remain 5/15/30/50.
- Validation: `npm run validate` passed; 179 tests passed, 0 failed, 0 skipped. Doctor: 5 passed, 1 expected warning for missing local `.env`; UI check passed (3 inline scripts, 185 unique IDs).
- Durable backup target: `/AutoMarket_v4_9_19_workspace.zip` in the ChatGPT Library, with the matching `.sha256` file; upload verification is performed after packaging.

## Latest checkpoint — v4.9.18

- Reconstructed from the verified v4.9.17 Library archive after the prior temporary runtime was lost; no unarchived v4.9.18 source was assumed to persist.
- Expired sessions are now removed when a stale token is presented, and startup prunes all already-expired session rows.
- Added an HTTP regression test that confirms the expired token receives no authenticated user and its session row is deleted.
- Release version is synchronized across package metadata, health endpoint, startup log, visible footer and preview.
- Validation: `npm run validate` passed; 178 tests passed, 0 failed, 0 skipped. Doctor: 5 passed, 1 expected warning for missing local `.env`; UI check passed (3 inline scripts, 209 unique IDs).
- Backup packaging now retains only the preview matching the current release version, avoiding multiple identical historical HTML copies in every archive.

## Latest checkpoint — v4.9.17

- Fixed a seat-quota edge case: invite acceptance now validates all reserved seats, including pending invitations, against the current package after a downgrade.
- Added an HTTP regression test for downgrade, over-capacity pending invitations, revocation and subsequent successful acceptance.
- Release version remains synchronized across package metadata, health endpoint, startup message and visible footer.
- Validation results are recorded in TEST_REPORT.md.

## Latest checkpoint — v4.9.16

- Continued from the verified v4.9.15 recovery workspace.
- Fixed a release metadata mismatch: package metadata, health endpoint, server startup log, footer and version assertions now consistently report 4.9.16.
- Added a cross-file regression test to prevent future version drift.
- Validation results are recorded in TEST_REPORT.md.

## Latest checkpoint — v4.9.15 (reconstructed and verified)

- Restored the source-backed v4.9.14 workspace from the Library archive.
- Reimplemented search-history scroll restoration: each pushed search state stores the prior entry's scroll offset; popstate restores URL filters and then restores the target entry's scroll offset after results reload.
- Added `test/search-history-scroll.test.mjs`.
- Validation: `npm run validate` passed; 175 tests passed, 0 failed; doctor 5 passed with one expected missing-`.env` warning; UI check passed (3 inline scripts, 209 unique IDs).
- The later assistant-reported v4.9.16–v4.9.23 source changes were not present in the recovered archive and are not represented as completed here. Their exact code diffs could not be recovered from available source artifacts.

## Latest checkpoint — v4.9.14

- Public search now tokenizes multi-word queries and requires every term to match at least one searchable vehicle field (make, model, city or description).
- Single-character model tokens remain supported.
- Sort modes use listing ID as a final tie-breaker.
- Added `test/search-relevance.test.mjs`.
- Restored source base: latest Library workspace archive available in this turn was v4.9.13; v4.9.14 is the first source-backed update after that archive.

## Historical checkpoint — v4.9.13

- Improved the listing photo upload recovery path: when one or more images fail, the browser retains those File objects for the active session and renders an accessible retry button.
- Retry reuses only the failed files; successful uploads are not resent. A completed retry clears the in-memory queue. Files are not persisted across reloads, so the seller must reselect them after leaving or refreshing the page.
- Added regression tests for retry behavior and queue cleanup.
- Automated validation and health check results are recorded in TEST_REPORT.md. Interactive browser and real-device testing remain outstanding.

## Historical checkpoint — v4.9.13

- Fixed seller draft restoration so it applies the validated payload directly, without depending on a second localStorage read. This covers imported portable backups as well as locally saved drafts.
- Draft restoration can restore the saved wizard step without being blocked by validation intended for manual forward navigation; ordinary navigation still validates required fields.
- Empty/unsupported restore payloads now produce a clear message, and import success is shown only after fields were applied.
- Added four regression tests. `npm run validate`: 169 tests passed, 0 failed; UI check passed; Doctor 5 passed with one expected warning for missing local `.env`.
- Interactive browser and real-device testing remain outstanding.

## Latest checkpoint — v4.9.10

- Accessible searchable dropdowns are implemented for make, model and city in the seller publishing form.
- Suggestions open on focus or with the dropdown control, filter while typing, support keyboard navigation and preserve custom values.
- Model suggestions refresh according to the selected make.
- Automated verification: 165 tests passed, 0 failed; syntax/UI checks passed; doctor 5 passed with one missing `.env` warning.
- HTTP health endpoint returned version 4.9.10. Interactive browser and real-device testing remain outstanding.

## Latest checkpoint — v4.9.10

- Added accessible searchable dropdown pickers for seller listing make, model and city fields.
- Pickers open on focus or explicit toggle, filter the available options as the user types, and support ArrowUp/ArrowDown, Enter and Escape.
- Custom values remain valid and are not restricted to the static suggestions.
- Model suggestions continue to refresh according to the selected make.
- Added `test/searchable-vehicle-pickers.test.mjs` covering picker wiring, keyboard/accessibility behavior and custom-value support.
- Static checks and automated tests are recorded in `TEST_REPORT.md`. Interactive browser and real-device testing remain outstanding.

## Latest checkpoint — v4.9.8

- Enforced the intended single-business membership model at the SQLite layer with a unique index on `seller_team_members.user_id`.
- Invitation acceptance now performs invite validity, account email, existing membership, membership insert and invite consumption under one `BEGIN IMMEDIATE` transaction.
- Concurrent acceptance attempts for two businesses return one success and one conflict; only one membership and one consumed invite remain.
- Startup migration retains the oldest membership when reconciling any legacy duplicate memberships before creating the unique index.
- Added `test/team-membership-isolation.test.mjs` with an HTTP race test and direct database invariant assertion.
- Interactive browser verification and production deployment have not been performed.

## Latest checkpoint — v4.9.7

- Bulk listing status and bulk price operations now acquire `BEGIN IMMEDIATE` before reading the selected listings, so validation is based on the locked, current state rather than a stale pre-transaction snapshot.
- Bulk status updates use conditional writes against the observed status and require exactly one affected row; price updates also condition on the observed price and `published` state.
- Both bulk workflows roll back the complete batch—including prior row updates, audit/history rows and buyer notifications—if any later row fails.
- Added HTTP/SQLite regression coverage using controlled SQLite triggers to force a mid-batch failure and verify that no partial state, activity or price history remains.
- Validation: 158 tests passed, 0 failed; `npm run check` and `npm run doctor` recorded in `TEST_REPORT.md`. Interactive browser verification and production deployment have not been performed.

## Latest checkpoint — v4.9.6

- Individual seller status actions (`pause`, `resume`, `sold`, `reopen`) now run in one SQLite write transaction.
- Ownership and status are re-read under `BEGIN IMMEDIATE`; stale or invalid transitions return without audit, notification or review-history side effects.
- Listing status, activity audit, buyer notifications and resubmission/reopen review history commit atomically.
- Added HTTP integration coverage for the full seller status lifecycle and verified that resumed/reopened listings remain hidden until admin publication.
- Validation: pending final run below. Interactive browser verification and production deployment have not been performed.

## Latest checkpoint — v4.9.6

- Version: 4.9.6
- Verified the full seller-correction loop through HTTP integration: `needs_changes` → seller edits and resubmits → `pending_review` → admin approval → `published`.
- Confirmed corrected seller disclosures and review history persist, correction reason is cleared, and public search excludes the listing until approval.
- Added regression coverage in `test/listing-lifecycle.test.mjs`.
- Interactive browser verification and production deployment have not been performed.

## Latest checkpoint — v4.9.4

- Version: 4.9.4
- Admin review decisions (publish, request changes, reject) revalidate listing state under a SQLite write lock; conditional updates must affect exactly one row before audit/notification writes commit.
- Editing an existing listing now runs vehicle-field updates, seller disclosure upsert, status transition to `pending_review`, seller activity, price-change activity, review history and buyer update notifications in one `BEGIN IMMEDIATE` SQLite transaction.
- The update is conditional on the listing's previously read status, preventing a stale edit from silently overwriting a concurrent status transition.
- Added `test/listing-lifecycle.test.mjs`, an HTTP integration test against an isolated SQLite database. It verifies editing a published listing, disclosure persistence, audit/review records, seller visibility and removal from public search while awaiting review.
- Validation: 155 tests passed, 0 failed; final validation is recorded in TEST_REPORT.md.
- Interactive browser verification and production deployment have not been performed.

## Previous checkpoint — v4.9.1
- Persistent image ordering for existing seller listings; first image is the cover.
- Accessible move-left/move-right controls and atomic owner/admin API validating the complete image set.
- New uploads append; deletion compacts order.

# AutoMarket — canonical project checkpoint

## Current source state
- Version: 4.9.13
- Product: Hebrew-first, RTL used-car marketplace; buyer search/comparison, vehicle detail, seller publishing and simple listing management.
- Seller drafts: local auto-save, safe v1-to-v2 migration, 30-day expiry, page-exit flush, text-only portable JSON export/import with strict allowlist and size validation. Images are never included in draft backups.
- Business inventory CSV export: owner and admin team access is tenant-scoped; sales-role export is denied; CSV formula-injection protection is retained.
- Homepage vehicle-category shortcuts now apply supported search filters, expose selected state accessibly, and respect reduced-motion preferences.
- Saved-search management uses escaped data attributes and delegated events instead of interpolating user-controlled names into inline JavaScript; loading, retry, empty, confirmation and status states are clearer.
- Listing submission now enforces server-side text length/control-character limits and strict decimal integer ranges; the seller form mirrors those constraints.
- Listing photo uploads use SHA-256 fingerprints and reject duplicate image bytes per listing; a partial unique index protects concurrent requests.
- Seller live publishing preview now shows the selected cover image and photo count, plus accident, service-history, test-expiry and known-fault declarations with an explicit non-verification disclaimer.
- Current validation is recorded in TEST_REPORT.md.

## Product constraints to preserve
- Keep AutoMarket a focused car classifieds marketplace, not a CRM.
- Buyer decides whether a vehicle suits them; do not score or judge the buyer's choice.
- Distinguish seller declarations from independently verified facts. Never imply a registry, valuation, inspection or other external source verified a fact unless an actual integration proves it.
- Reference-price comparisons based on AutoMarket listings must be labeled as asking prices, never completed sale prices.
- Seller account stays simple: manage business details and listings. Avoid complex staff roles, task queues and CRM workflows in the primary experience.
- Personal area remains easy to find near the top; maintain mobile-first Hebrew RTL presentation.

## Existing marketplace capabilities in this source
- Search, advanced filters, shareable search links, saved searches and match notifications.
- Listing details, photo gallery, comparison, favorites, private buyer notes and purchase-journey tracking.
- Seller publishing wizard, photo ordering, declarations, moderation flow, seller listing management and business storefront basics.
- Seller listing quotas and price history; notification center with pagination and account-scoped controls.
- Browser security headers, static no-cache behavior and revoke-all-sessions control.

## Remaining real-world work (not claimed as implemented)
- Run the app in a real iPhone Safari session and complete end-to-end testing on real devices.
- Configure production secrets, persistent hosting, backups, monitoring and deployment pipeline.
- Integrate and verify official vehicle data / valuation sources where licensing and access permit.
- Integrate a reliable map/inspection-center provider and verify coverage and business data.
- Implement real payment/subscription processing and sponsored-ad billing only after provider selection and compliance review.
- Add real push/email/WhatsApp delivery only through configured providers with user consent.
- Review privacy, consumer-protection, accessibility and security requirements before public launch.

## Release artifacts
- Standalone preview: `AutoMarket_v4_8_preview.html`
- Complete workspace: `AutoMarket_v4_8.zip`
- Release verification: `npm run validate` — 146 tests passed; one expected warning for missing local `.env`.


## Latest checkpoint — v4.9.1
- Gallery now handles unavailable image files gracefully in the detail view, thumbnail strip and full-screen viewer.
- Selecting a new image resets the relevant fallback state; image navigation and count remain available.
- Regression tests added. External image hosting and real-device testing remain unverified.

- Buyer favorites now retain unavailable listings with their current status, so personal notes and tracking are not lost when a seller pauses, sells, deletes or edits a listing.
- Buyers who saved a published listing receive an in-app notice when the seller edits it and sends it back for review.
- Notification preference is respected; no external push/email delivery is implied.
- v4.9.0 release validation and artifacts are recorded in TEST_REPORT.md.

## v4.9.0 release verification
- `npm run validate`: 151 passed, 0 failed; environment doctor has one expected warning because `.env` is intentionally not included.
- Preview: `AutoMarket_v4_8_preview.html`.
- Complete workspace: `AutoMarket_v4_8.zip`.


## Unreleased development — Searchable publishing fields
- Vehicle publishing now offers searchable suggestions for make, model and city using native datalist controls. The model suggestion list adapts to the manufacturer. Free-text values remain accepted so uncommon and newer vehicles can still be listed.
- Existing select fields continue to use fixed option menus.


## v4.9.0 release verification
- `npm run validate`: 151 passed, 0 failed.
- UI check: 3 inline scripts, 207 unique IDs.
- Searchable vehicle make/model/city suggestions are covered by a regression test.

## v4.9.1 validation update
- `npm run check`: PASS.
- `npm test`: 152 passed, 0 failed.
- `npm run doctor`: 5 passed, 0 failed, 1 warning (local `.env` absent).
- Browser E2E and production migration/deployment were not run.


## Latest checkpoint — v4.9.9

- Photo uploads now continue through the complete selected batch when an individual image is rejected or the connection fails, rather than stopping at the first failure.
- The seller receives an accurate partial-success summary with the names of failed images and guidance to complete uploads from the personal area.
- Client-side upload eligibility continues to enforce supported JPEG/PNG/WEBP MIME types, non-empty files, a 5MB per-image limit and a maximum of six files. Server-side checks remain authoritative.
- Added regression tests for continued batch processing, truthful partial-result messaging and retained file constraints.
- Validation: 162 tests passed, 0 failed; server syntax and UI structural checks passed; doctor 5 passed, 1 expected warning for missing local `.env`.
- This release was reconstructed from the available v4.9.8 archive. Earlier conversational claims about v4.9.9 seat-quota code were not present in that archive and are not represented as verified in this release.
- Interactive browser verification, real-device testing and production deployment have not been performed.

## Release note — v4.9.10 searchable vehicle pickers

- Accessible searchable dropdowns now appear for make, model and city in the seller publishing form.
- Options open on focus or with an explicit dropdown control, filter as the seller types, and support ArrowUp/ArrowDown, Enter selection and Escape dismissal.
- Custom values remain allowed; suggestions are not restrictive catalogs. Model suggestions update with the selected make.
- Added `test/searchable-vehicle-pickers.test.mjs` and updated version assertions.
- Validation: 165 tests passed, 0 failed; `npm run check` passed; doctor 5 passed with one missing-local-`.env` warning. Interactive browser and real-device testing remain outstanding.


## Historical checkpoint — v4.9.13

- Business package seat limits are enforced server-side: private 1, basic 2, advanced 5, premium 10, including the owner.
- Active members and unexpired pending invitations reserve seats. Invitation creation uses `BEGIN IMMEDIATE` to prevent concurrent overbooking; acceptance rechecks current capacity so plan downgrades cannot overfill an account.
- `/api/me/team` and `/api/me/plan` expose seat usage; the account UI displays a simple usage indicator and disables new invitations when capacity is full.
- No new staff-management workflows were added.
- Regression test covers basic plan invitation cap, pending reservation, successful acceptance and blocked over-capacity invitation.


## Continuity safeguard — 2026-12-12
- Added `CONTINUITY_PROTOCOL.md` as the mandatory cross-chat handoff and recovery procedure.
- Added `npm run backup` to run validation, create a versioned workspace archive, embed `BACKUP_MANIFEST.json`, test ZIP integrity and write a SHA-256 file.
- Added `npm run verify-backup` to verify the archive checksum and ZIP integrity.
- Git history is initialized for the actual source tree; each development batch must be committed before its durable Library backup is uploaded.
- A workspace file under `/mnt/data` alone is not considered durable. The release is only considered backed up after ZIP and checksum are uploaded to the ChatGPT Library and the upload result is verified.
- This protocol prevents unverified conversational claims from becoming project state. Any change without source, regression test where applicable, validation and archive is marked unverified.

- Durable recovery archive uploaded and verified in ChatGPT Library at `/AutoMarket_v4_9_17_workspace.zip`; matching checksum at `/AutoMarket_v4_9_17_workspace.zip.sha256`.
- Standalone recovery procedure is also stored at `/AutoMarket_CONTINUITY_PROTOCOL.md`.
- Source-control commit for the continuity workflow: `0f829e33837acba88878aa9326447e19e476a3e8` (documentation/checkpoint-only follow-up commits may advance this hash).
