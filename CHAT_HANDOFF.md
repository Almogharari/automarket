# AutoMarket — new chat handoff

Continue the existing AutoMarket project. Do not restart, rebuild completed features, or rely on chat history.

## Verified handoff baseline — 2026-12-26
- Repository: https://github.com/Almogharari/automarket
- Branch: main; canonical source: workspace/
- Application version: v4.9.70
- Verified source commit: fd10e58d4c955e469ceedd582369ec7a15ea2232
- GitHub Actions backup #352: SUCCESS; all substantive steps passed.
- Full validation: 248 passed / 0 failed / 0 skipped.
- Mobile WebKit workflow #108: SUCCESS; mobile, desktop and accessible-name smoke checks passed.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-352-fd10e58
- Assets: AutoMarket_v4_9_70_workspace.zip + AutoMarket_v4_9_70_workspace.zip.sha256
- ZIP SHA-256: 0ecb147e0a6b69ba8292f37a23f35bb1dd3b3187d72999495cfe1eaf952cc04a

## Latest work
- Added WebKit accessibility smoke checks for visible buttons, form fields and dialogs.
- Fixed missing accessible names on the admin token field and seller profile dialog.
- Kept the v4.9.70 preview byte-for-byte synchronized with public/index.html.
- 248 application tests passed; production container smoke test and permanent source backup passed.
- Encrypted S3-compatible live-data backup uploader remains optional and mock-tested only; no real bucket or remote restore is configured.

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
