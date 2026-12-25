# AutoMarket — new chat handoff

Continue the existing AutoMarket project. Do not restart, rebuild completed features, or rely on chat history.

## Verified state — 2026-12-25
- Repository: https://github.com/Almogharari/automarket
- Branch: main
- Canonical source: workspace/
- Application version: v4.9.70
- Verified source commit: 438f36d321b65acbc829a455ffe558597764a9e5
- Latest automatic backup: Actions #337 — SUCCESS; all seven substantive steps passed.
- Latest release: https://github.com/Almogharari/automarket/releases/tag/backup-337-438f36d
- Assets: AutoMarket_v4_9_70_workspace.zip + AutoMarket_v4_9_70_workspace.zip.sha256
- ZIP SHA-256: b2093c92923746c3b7fb415ee0714ce5eb61d3d06db96f8dce63d27f7b90e338
- Latest recorded full test suite: Actions #325 — 241 passed / 0 failed / 0 skipped. Latest recorded WebKit acceptance workflow #92 passed. Actions #337 reconstruction/validation and production-container smoke test also passed.

## Mandatory start procedure
1. Read CONTINUITY_PROTOCOL.md, PROJECT_CHECKPOINT.md, this file, workspace/PROJECT_CHECKPOINT.md, workspace/CHANGELOG.md, workspace/TEST_REPORT.md, workspace/package.json and workspace/PRODUCTION_READINESS.md from current main.
2. Verify current main commit, latest Actions run and every job/step, and latest release with both assets. Do not assume the values above remain latest.
3. Resolve any source/checkpoint/test/backup mismatch before editing.
4. Continue from the latest verified workspace. Work in large end-to-end batches, add regression tests and update durable handoff docs.
5. User cannot install npm on Windows; run Node.js 22+ validation in GitHub Actions.
6. Wait for every required check to reach terminal success; inspect and fix failures; rerun. Never claim pending checks passed.
7. Verify a new permanent ZIP + SHA-256 backup before reporting completion.

## Product boundaries and user preferences
AutoMarket is a simple Israeli vehicle classifieds marketplace, not a CRM. Preserve package quotas: private 5 listings/1 user; basic 15/2; advanced 30/5; premium 50/10. Keep team access simple. Buyer decides vehicle suitability; distinguish seller claims from independently verified facts. Hebrew RTL, mobile-first, polished UX. Work in large batches, concise Hebrew, no repeated completed work, no requests to upload backups.

## Remaining launch blockers
- Physical iPhone/Safari acceptance.
- Hosting provider, domain, persistent volume and production secrets; no public deployment yet.
- Payment, email and SMS providers not connected.
- Encrypted off-site backups for live customer data and photos must be configured and restore-tested.

ChatGPT may still impose a maximum conversation length; it cannot be disabled. The GitHub handoff and verified releases preserve the project state so a new chat can resume without losing work.
