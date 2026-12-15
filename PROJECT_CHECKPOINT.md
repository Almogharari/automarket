# AutoMarket project checkpoint — v4.9.49

## Latest development batch — v4.9.49
- Extended the seller deletion HTTP lifecycle regression to send two concurrent DELETE requests against the same published listing.
- Verified SQLite write serialization permits exactly one successful deletion (200) and returns 404 to the competing request.
- Verified exactly one deletion audit event is written, image metadata is removed, the physical image file is unlinked, public search no longer returns the listing, and private detail access is denied.
- No API contract, database schema, package quota or product-scope change.
- `npm run validate`: PASS — doctor 5 passed / 1 expected warning (local `.env` intentionally absent); UI check passed (3 inline scripts, 193 unique IDs); continuity check passed (12 handoff artifacts and byte-identical preview); 192 tests passed, 0 failed, 0 skipped.
- `npm run backup`: PASS — versioned ZIP created, SHA-256 sidecar generated, ZIP integrity passed, clean extraction passed, embedded manifest matches the release commit, restored Git tree is clean and identical, and preview/source bytes match.
- Local recovery archive: `backups/AutoMarket_v4_9_49_workspace.zip` (the final archive is regenerated from the documentation commit). Library upload/read-back is not yet verified.

# AutoMarket project checkpoint — v4.9.48

## Latest development batch — v4.9.48
- Added a real filesystem-level deletion assertion to the HTTP listing lifecycle test: a published listing with an actual image file is deleted; the listing image row is removed and the physical file returns ENOENT after the request.
- Existing lifecycle coverage verifies edit/resubmit, moderation before republication, pause/resume/sold/reopen transitions, accurate deletion audit, public/private visibility and repeat-delete behavior.
- Existing authorization suites cover owner/admin/sales roles, cross-tenant access, private media and quota isolation. Photo suites cover MIME/size validation, retry behavior, review on photo changes, and media visibility across listing states.
- Product scope and seller package quotas remain unchanged.
- Real browser rendering, iPhone Safari, production deployment and live third-party integrations remain unverified and are not represented as passed.
- Final `npm run validate`: PASS — doctor 5 passed / 1 expected warning (local `.env` absent by design); UI check passed (3 inline scripts, 193 unique IDs); continuity check passed (12 handoff artifacts, synchronized release and byte-identical preview); **192 tests passed, 0 failed, 0 skipped**.
- `npm run backup` and `npm run verify-backup`: PASS — ZIP integrity, SHA-256, clean extraction, embedded manifest/Git identity, restored clean tree and preview/source byte identity verified. Final archive is generated from the release commit.
- Real browser rendering, iPhone Safari, production deployment and live third-party integrations remain unverified.

# AutoMarket project checkpoint — v4.9.48

## Latest development batch — v4.9.48
- Made seller listing deletion transactional. The current listing status is read under `BEGIN IMMEDIATE`; the status tombstone, accurate audit event and image-record cleanup commit atomically. Physical image files are unlinked after commit.
- Fixed deletion audit accuracy: `old_value` now contains the actual prior status (for example `published`) rather than the incorrect constant `active`.
- Added an HTTP lifecycle regression test covering public visibility before and after deletion, private detail denial, accurate audit values and repeat deletion returning 404.
- Product scope and seller package quotas remain unchanged.
- Browser-rendered UI, real iPhone Safari, production deployment and live third-party integrations remain unverified.
- Updated stale release-version assertions in legacy test suites; historical test names were retained.
- `npm run validate`: PASS — doctor 5 passed / 1 expected missing-local-`.env` warning; UI and continuity checks passed; 192 tests passed, 0 failed, 0 skipped.
- `npm run backup` and `npm run verify-backup`: PASS — ZIP integrity, SHA-256, clean extraction, embedded release manifest, Git identity, restored clean tree and preview/source identity verified.
- Initial v4.9.48 archive SHA-256: `912dfcadd88a1d381d5a30de7758b6b8cb8325a4971d6a8a3f8ca03017f7397a`; a final archive is regenerated after this checkpoint update.
- Library ZIP upload/read-back is not verified; the prior release ZIP upload was rejected by the Library storage limit. The archive remains available as a local download.

# AutoMarket project checkpoint — v4.9.45

## Latest development batch — v4.9.45
- Added an HTTP-level end-to-end regression test covering the buyer-to-seller marketplace journey: seller listing creation, admin publication, public search, public detail, buyer inquiry submission, seller inbox delivery and seller notification.
- Verified tenant isolation in the same journey: a different seller cannot read the inquiry, and anonymous access to the seller inbox is rejected.
- The test cleans up all created records and uses unique accounts to avoid cross-test contamination.
- Version metadata is synchronized across package, server startup, visible footer and standalone preview.
- `npm run validate`: PASS — doctor 5 passed / 1 expected missing-local-`.env` warning; UI and continuity checks passed; 190 tests passed, 0 failed, 0 skipped.
- Browser-rendered UI, real iPhone Safari, production deployment and live third-party integrations remain unverified.

# AutoMarket project checkpoint — v4.9.44

## Latest development batch — v4.9.44
- Restored from the newest complete Library workspace ZIP available: v4.9.33. SHA-256 matched its Library sidecar and ZIP integrity passed before extraction.
- Important recovery boundary: the Library contained preview and checksum artifacts for v4.9.34–v4.9.43 but no corresponding complete workspace ZIP. Those conversationally described revisions are not assumed to exist in source. This checkpoint describes only the recovered v4.9.33 tree plus the v4.9.44 changes below.
- Fixed seller draft autosave account binding: scheduled writes capture the originating account ID and snapshot, so a delayed callback cannot persist one account’s data under another account key.
- Account changes reset the seller form, selected local photos and wizard position before initializing the new account’s draft.
- Regression tests cover delayed save account binding and account-switch cleanup.
- `npm run validate`: passed — doctor 5 passed / 1 expected missing-`.env` warning; UI and continuity checks passed; 189 tests passed, 0 failed, 0 skipped. Preview is byte-identical to `public/index.html`.
- Source change commit: `71933abab859183c1685734572ff9453abbf1d01`; subsequent release-documentation commits are captured in the archive Git manifest.
- Validation: `npm run validate` passed with 189 tests, 0 failures, 0 skipped; one expected missing-`.env` warning.

## Product constraints
- Focused Israeli vehicle classifieds marketplace, not a CRM.
- Hebrew RTL, mobile-first, simple buyer and seller journeys.
- Package limits: private 5 listings/1 user; basic 15/2; advanced 30/5; premium 50/10.
- Buyer decides suitability; no buyer scoring. Seller declarations remain distinct from independently verified facts. Asking prices are not sale prices.
- Browser/device acceptance, production deployment, live integrations and real iPhone Safari remain outstanding until actually tested.

## Source baseline and recovery
- Restored archive: AutoMarket_v4_9_33_workspace.zip. SHA-256: b7b9c7b842c433afc0dbfc7009c940e4a10d12ca646ab0bf9cea096c77b767a1.
- Baseline Git HEAD: 5b2e3fa (clean).
- Previous claims for versions v4.9.34–v4.9.43 are retained as conversational history only, not verified implementation.

## Latest development batch — v4.9.44
- Restored from the newest complete Library workspace ZIP available: v4.9.33. SHA-256 matched its Library sidecar and ZIP integrity passed before extraction.
- Important recovery boundary: the Library contained preview and checksum artifacts for v4.9.34–v4.9.43 but no corresponding complete workspace ZIP. Those conversationally described revisions are not assumed to exist in source. This checkpoint describes only the recovered v4.9.33 tree plus the v4.9.44 changes below.
- Fixed seller draft autosave account binding: scheduled writes capture the originating account ID and snapshot, so a delayed callback cannot persist one account’s data under another account key.
- Account changes reset the seller form, selected local photos and wizard position before initializing the new account’s draft.
- Regression tests cover delayed save account binding and account-switch cleanup.
- `npm run validate`: passed — doctor 5 passed / 1 expected missing-`.env` warning; UI and continuity checks passed; 189 tests passed, 0 failed, 0 skipped. Preview is byte-identical to `public/index.html`.
- Source change commit: `71933abab859183c1685734572ff9453abbf1d01`; subsequent release-documentation commits are captured in the archive Git manifest.
- Validation: `npm run validate` passed with 189 tests, 0 failures, 0 skipped; one expected missing-`.env` warning.

## Product constraints
- Focused Israeli vehicle classifieds marketplace, not a CRM.
- Hebrew RTL, mobile-first, simple buyer and seller journeys.
- Package limits: private 5 listings/1 user; basic 15/2; advanced 30/5; premium 50/10.
- Buyer decides suitability; no buyer scoring. Seller declarations remain distinct from independently verified facts. Asking prices are not sale prices.
- Browser/device acceptance, production deployment, live integrations and real iPhone Safari remain outstanding until actually tested.

## Source baseline and recovery
- Restored archive: AutoMarket_v4_9_33_workspace.zip. SHA-256: b7b9c7b842c433afc0dbfc7009c940e4a10d12ca646ab0bf9cea096c77b767a1.
- Baseline Git HEAD: 5b2e3fa (clean).
- Previous claims for versions v4.9.34–v4.9.43 are retained as conversational history only, not verified implementation.

# AutoMarket project checkpoint — v4.9.46

## Latest development batch — v4.9.46
- Added a real concurrent HTTP regression test for private seller listing quotas: after four active/pending listings, two simultaneous creation requests race for the final slot.
- Verified exactly one request returns 201 and one returns 409 `listing_quota_reached`; persisted inventory and server-reported usage remain exactly five.
- The test uses a unique registered account and deletes it after completion.
- Product scope and package quotas remain unchanged.
- Browser-rendered UI, real iPhone Safari, production deployment and live third-party integrations remain unverified.
- Final `npm run validate`: PASS — doctor 5 passed / 1 expected missing-local-`.env` warning; UI check passed (3 inline scripts, 193 unique IDs); continuity check passed (12 handoff artifacts); 191 tests passed, 0 failed, 0 skipped.
- Source commit: `84448dd2d542ceaf154e0d4dde41ca123390a35e`.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256 and ZIP integrity verified; clean extraction passed; embedded release manifest matches the Git commit; restored Git tree is clean; preview is byte-identical to `public/index.html`.
- Local archive: `backups/AutoMarket_v4_9_46_workspace.zip`; SHA-256 `2e9498893c5fa4b50be885a9995cc3a573e85eaf2475dbff2046c067a2b95f7d`.
- Library upload has not been verified for this release. The previous ZIP upload was rejected by the Library storage limit; the v4.9.46 archive must not be described as a durable Library recovery point until uploaded and read back.
