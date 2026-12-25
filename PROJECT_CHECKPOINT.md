# AutoMarket — Project Checkpoint

Last verified: 2026-12-26
Repository: Almogharari/automarket
Branch: main
Canonical editable source: workspace/
Application version: v4.9.70
Verified source commit: ac743ecfdcb8f0b2c7de6d4e318c93f35435582e

## Current verified state
- GitHub Actions automatic backup #348: SUCCESS; all seven substantive workflow steps passed, including workspace reconstruction/validation/package, production-container smoke test, workspace persistence, permanent release and secondary artifact upload.
- Full validation in #348: **248 tests passed, 0 failed, 0 skipped**.
- Mobile WebKit workflow #104: SUCCESS; all steps passed, including mobile and desktop browser checks.
- Latest permanent backup: https://github.com/Almogharari/automarket/releases/tag/backup-348-ac743ec
- Release assets: AutoMarket_v4_9_70_workspace.zip (4,450,746 bytes) and SHA-256 sidecar (99 bytes).
- ZIP SHA-256: 9473485a8c20cb7d8567e8c758bcffe15e9dfe050f56bb0524fc4d453e12dfb3.
- Added optional S3-compatible off-site publishing for already AES-256-GCM-encrypted live-data snapshots. The manifest uploads last; incomplete configuration and non-HTTPS remote endpoints fail closed. Mock storage and failure-recovery tests passed.
- Off-site storage is not yet provisioned or tested against a real provider; credentials, bucket lifecycle/retention and scheduled execution still need setup. Local encrypted backup remains available.
- Application version remains v4.9.70; the new functionality is backup/deployment infrastructure, not a marketplace UI release.

## Remaining before launch
1. Physical iPhone/Safari acceptance: forms, menus, photo upload, sign-in and cellular network behavior.
2. Choose hosting provider, domain, persistent storage and production secrets; then deploy publicly over HTTPS.
3. Provision S3-compatible storage credentials, bucket versioning/lifecycle retention and scheduled off-site backups; perform a real remote restore test.
4. Select/connect payment, email and SMS providers; verify webhooks, reconciliation, refunds and delivery.

## Product constraints
Focused Israeli vehicle classifieds marketplace, Hebrew RTL and mobile-first; not a CRM. Package limits: private 5 ads/1 user; basic 15/2; advanced 30/5; premium 50/10. Buyer decides suitability. Seller declarations remain distinct from independently verified facts.

## Continuity rules
- Read CONTINUITY_PROTOCOL.md and CHAT_HANDOFF.md first, then current workspace checkpoint, changelog, test report and package version.
- Verify current main commit, latest Actions jobs and latest Release assets before editing; values above are the verified baseline, not a substitute for live checks.
- Continue from workspace/; never rebuild completed features or ask the user to upload ZIPs.
- User cannot install/use npm locally on Windows. Run validation through GitHub Actions with Node.js 22+.
- Every meaningful batch: add regression tests, update checkpoint/report, commit, wait for all checks to finish, verify ZIP + SHA-256 backup.
- Never claim a running check passed. Keep Hebrew updates concise and work in large end-to-end batches.
