# AutoMarket — new chat handoff

Continue the existing AutoMarket project. Do not restart, rebuild completed features, or rely on chat history.

## Verified handoff baseline — 2026-12-26
- Repository: https://github.com/Almogharari/automarket
- Branch: main; canonical source: workspace/
- Application version: v4.9.70
- Verified source commit: ac743ecfdcb8f0b2c7de6d4e318c93f35435582e
- GitHub Actions backup #348: SUCCESS; all substantive steps passed.
- Full validation: 248 passed / 0 failed / 0 skipped.
- Mobile WebKit workflow #104: SUCCESS; mobile and desktop checks passed.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-348-ac743ec
- Assets: AutoMarket_v4_9_70_workspace.zip + AutoMarket_v4_9_70_workspace.zip.sha256
- ZIP SHA-256: 9473485a8c20cb7d8567e8c758bcffe15e9dfe050f56bb0524fc4d453e12dfb3.

## Latest work
- Added optional AWS Signature V4 publishing of encrypted live-data snapshots to S3-compatible object storage.
- The uploader sends only AES-256-GCM encrypted files, publishes the authenticated manifest last, rejects partial credentials/unsafe paths/non-HTTPS endpoints and preserves the local snapshot if remote upload fails.
- Docker Compose passes off-site credentials only to the backup container; .env.example and production readiness docs describe configuration.
- Mock S3 tests verify successful upload, manifest-last ordering, HTTPS enforcement, partial configuration rejection and local snapshot retention after remote failure.
- Real provider bucket/credentials, lifecycle retention, scheduling and a real remote restore test are still pending. No production credentials have been selected or configured.

## Mandatory start procedure
1. Read CONTINUITY_PROTOCOL.md, PROJECT_CHECKPOINT.md, this file, workspace/PROJECT_CHECKPOINT.md, workspace/CHANGELOG.md, workspace/TEST_REPORT.md, workspace/package.json and workspace/PRODUCTION_READINESS.md from current main.
2. Verify current main commit, latest Actions runs and every job/step, and latest Release with both backup assets. Do not assume the values above remain latest.
3. Resolve any source/checkpoint/test/backup mismatch before editing.
4. Continue from the newest verified workspace. Work in large end-to-end batches, add regression tests and update durable handoff docs.
5. User cannot install npm on Windows; run Node.js 22+ validation in GitHub Actions.
6. Wait for every required check to reach a terminal state; inspect and fix failures; rerun. Never claim pending checks passed.
7. Verify a new permanent ZIP + SHA-256 backup before reporting completion.

## Product boundaries and preferences
AutoMarket is a simple Israeli vehicle classifieds marketplace, not a CRM. Preserve package quotas: private 5 listings/1 user; basic 15/2; advanced 30/5; premium 50/10. Keep team access simple. Buyer decides vehicle suitability; distinguish seller claims from independently verified facts. Hebrew RTL, mobile-first, polished UX. Work in large batches, concise Hebrew, no repeated completed work, no requests to upload backups.

## Remaining launch blockers
- Physical iPhone/Safari acceptance.
- Hosting provider, domain, persistent volume and production secrets; no public deployment yet.
- Off-site object-storage provider, bucket credentials, lifecycle retention, scheduled execution and real restore test.
- Payment, email and SMS providers not connected.

ChatGPT may still impose a maximum conversation length; it cannot be disabled. The GitHub handoff and verified releases preserve project state so a new chat can resume without losing work.
