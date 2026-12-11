# AutoMarket v4.9.19 — Test report

## Change under test

- Seller inquiry area is a simple buyer-message inbox with direct contact links.
- Seller-facing CRM controls and dashboards are absent from the account UI.
- Business account user management remains limited to invitations, seat usage, member removal and pending invitation cancellation.
- Package UI shows the agreed user limits alongside listing quotas.
- `npm run validate`: PASS. `npm run doctor`: 5 passed, 1 expected warning (local `.env` absent), 0 failed. `npm run check`: PASS; 3 inline scripts and 185 unique IDs. `npm test`: 179 passed, 0 failed, 0 skipped.
- Interactive browser and real-device testing remain outstanding.

# AutoMarket v4.9.18 — Test report

## v4.9.18 change under test

- Expired session tokens are rejected and their database rows are deleted when presented.
- Server startup removes expired session rows.
- Added HTTP regression coverage for token rejection and row cleanup.
- `npm run validate`: PASS. `npm run doctor`: 5 passed, 1 expected warning (local `.env` absent), 0 failed. `npm run check`: PASS; 3 inline scripts and 209 unique IDs. `npm test`: 178 passed, 0 failed, 0 skipped.

# AutoMarket v4.9.18 — Recovery and test report

## Verified recovery baseline

- Recovered from the Library archive `AutoMarket_v4_9_14_workspace.zip`.
- The archive's internal folder name is `AutoMarket_v4_9_13`, but its `package.json`, README, checkpoint and test report identify the source as v4.9.14.
- Preserved the recovered baseline separately; this release is based on that source and does not claim the unavailable v4.9.18–v4.9.23 code was recovered.

## v4.9.15–v4.9.17 changes

- v4.9.15: Added per-entry scroll-position persistence to search history navigation. Browser Back/Forward restores URL-backed search controls, reloads matching results, then restores the destination entry scroll offset. Added `test/search-history-scroll.test.mjs`.
- v4.9.16: Synchronized package metadata, health endpoint, startup log and visible footer version. Added a regression test for cross-surface consistency.
- v4.9.17: Invitation acceptance now checks total reserved seats after package downgrades. Added an HTTP regression test covering downgrade and invitation revocation.

## Validation performed in this recovered workspace

- `npm run doctor`: 5 passed, 1 warning, 0 failed. The warning is the expected absence of a local `.env`; `.env.example` is included.
- `npm run check`: passed; 3 inline scripts and 209 unique IDs.
- `npm test`: 177 passed, 0 failed, 0 skipped.
- `npm run validate`: passed.

## Existing verified capabilities in the recovered baseline

- Searchable make/model/city pickers in the publishing form.
- Search URL serialization/restoration and multi-filter public search.
- Saved searches and matching new-listing alerts.
- Notification feed pagination and account-scoped deletion.
- Failed photo upload retry within the active browser session.
- Package listing quotas and business seat limits.
- Listing lifecycle, photo ordering/review, and other regression-covered marketplace flows.

## Cross-surface version consistency

- Confirmed package metadata, `/api/health`, the server startup message and the visible footer all report 4.9.17. A dedicated regression test now checks these sources together.

## Not verified / not claimed

- Interactive browser end-to-end testing and real iPhone Safari testing.
- Production deployment or external provider integrations.
- Exact code changes previously described as v4.9.18–v4.9.23: those source revisions were not present in the recoverable archive. They must be reconstructed from source-backed requirements and tested before being called complete.


## Continuity safeguard validation — 2026-12-12
- `npm run validate`: 177 tests passed, 0 failed.
- Doctor: 5 passed, 1 expected warning because local `.env` is intentionally absent.
- UI check: 3 inline scripts, 209 unique IDs; passed.
- Added backup creation and checksum/integrity verification scripts; backup execution is verified separately after Git initialization.
