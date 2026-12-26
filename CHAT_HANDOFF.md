# AutoMarket — new chat handoff

Continue the existing AutoMarket project. Do not restart, rebuild completed features, or rely on chat history.

## Verified handoff baseline — 2026-12-26
- Repository: https://github.com/Almogharari/automarket
- Branch: main; canonical source: workspace/
- Application version: v4.9.70
- Latest validated application commit: b53df7224c4766f30eff7b46cd0dd95748167490
- GitHub Actions backup #361: SUCCESS; all substantive stages passed.
- Full validation: 248 passed / 0 failed / 0 skipped.
- Mobile WebKit workflow #116: SUCCESS; mobile, desktop and extended accessibility checks passed.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-361-b53df72
- Assets: AutoMarket_v4_9_70_workspace.zip + AutoMarket_v4_9_70_workspace.zip.sha256
- ZIP SHA-256: ba8ede9ee8712400a4d09b56750ff29fddd42a1e2f8eb752dd4a0c80d8fd6d1a

## Latest work
- Improved the buyer saved-vehicles screen: a buyer with no saved cars now gets a clear route back to search; filtered searches with no matches now offer one-tap reset of the search and filter.
- Added a regression test; full validation increased to 249 passed, 0 failed, 0 skipped. WebKit #116 and backup #361 passed.
- Fixed a real buyer-search restoration bug: query-string filters now restore before the initial listing fetch, preventing the first response from overwriting them.
- Added WebKit coverage for hero search URL, invalid price-range validation, quick budget filter toggle, SUV category shortcut and filter restoration after reload.
- Served HTML and v4.9.70 preview remain byte-identical.
- Expanded WebKit accessibility checks to cover visible links, image alt attributes, page title and exactly one main landmark, in addition to buttons, form fields and dialogs.
- Mobile and desktop WebKit checks passed; no uncaught frontend JavaScript errors or horizontal overflow.
- Preview and served HTML remain byte-identical.
- No app runtime behavior or version changed in this test-only batch.
- Encrypted S3-compatible live-data backup remains optional and mock-tested only; no real provider/bucket/remote restore configured.

## Cost constraint
Continue development and testing using GitHub Actions without paid hosting/object storage. Do not create paid accounts, provision services, deploy publicly or incur charges without explicit approval. GitHub Releases preserve source, not live customer data.

## Mandatory start procedure
1. Read CONTINUITY_PROTOCOL.md, PROJECT_CHECKPOINT.md, this file, workspace/PROJECT_CHECKPOINT.md, workspace/CHANGELOG.md, workspace/TEST_REPORT.md, workspace/package.json and workspace/PRODUCTION_READINESS.md.
2. Verify current main commit, latest Actions runs and every job/step, and latest Release with both backup assets.
3. Resolve source/checkpoint/test/backup mismatches before editing.
4. Continue from newest verified workspace. Work in large end-to-end batches, add regression tests and update durable handoff docs.
5. User cannot install npm on Windows; run Node.js 22+ validation in GitHub Actions.
6. Wait for all required checks to finish; inspect/fix failures; rerun. Never claim pending checks passed.
7. Verify a new permanent ZIP + SHA-256 backup before reporting completion.

## Product boundaries and preferences
AutoMarket is a simple Israeli vehicle classifieds marketplace, not a CRM. Preserve package quotas: private 5 listings/1 user; basic 15/2; advanced 30/5; premium 50/10. Keep team access simple. Buyer decides vehicle suitability; distinguish seller claims from independently verified facts. Hebrew RTL, mobile-first, polished UX. Work in large batches, concise Hebrew, no repeated completed work, no requests to upload backups.

## Remaining launch blockers
- Physical iPhone/Safari acceptance.
- Hosting provider, domain, persistent volume and production secrets; no public deployment yet.
- Off-site object-storage provider, bucket credentials, lifecycle retention, scheduling and real restore test.
- Payment, email and SMS providers not connected.

ChatGPT may impose a maximum conversation length; it cannot be disabled. GitHub handoff and verified releases preserve project state so a new chat can resume without losing work.
