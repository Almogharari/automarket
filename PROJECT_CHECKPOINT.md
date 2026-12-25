# AutoMarket — Project Checkpoint

Last verified: 2026-12-25
Repository: Almogharari/automarket
Branch: main
Canonical editable source: workspace/
Application version: v4.9.70
Verified source commit: 438f36d321b65acbc829a455ffe558597764a9e5

## Current verified state
- Latest automatic backup: GitHub Actions #337 — SUCCESS; all seven substantive workflow steps completed successfully, including workspace reconstruction/validation/package, production-container smoke test, workspace persistence, permanent release publication and secondary artifact upload.
- Latest permanent source backup: https://github.com/Almogharari/automarket/releases/tag/backup-337-438f36d
- Release assets verified: AutoMarket_v4_9_70_workspace.zip (4,435,129 bytes) and AutoMarket_v4_9_70_workspace.zip.sha256 (99 bytes).
- ZIP SHA-256: b2093c92923746c3b7fb415ee0714ce5eb61d3d06db96f8dce63d27f7b90e338.
- Latest recorded full application validation: Actions #325 — 241 passed, 0 failed, 0 skipped. Latest WebKit run recorded in workspace readiness notes: #92 passed. Backup #337's reconstruction/validation and production-container smoke-test steps also passed.
- Current source commit is a documentation correction only; application behavior and version remain unchanged.

## Remaining before launch
1. Physical iPhone/Safari acceptance: forms, menus, photo upload, sign-in and cellular network behavior.
2. Choose hosting provider, domain, persistent storage and production secrets; then deploy publicly over HTTPS.
3. Select/connect payment, email and SMS providers; verify webhooks, reconciliation, refunds and delivery.
4. Configure encrypted off-site backups for live customer records and uploaded photos, then test restore.

## Product constraints
Focused Israeli vehicle classifieds marketplace, Hebrew RTL and mobile-first; not a CRM. Package limits: private 5 ads/1 user; basic 15/2; advanced 30/5; premium 50/10. Buyer decides suitability. Seller declarations remain distinct from independently verified facts.

## Continuity rules
- Read CONTINUITY_PROTOCOL.md and CHAT_HANDOFF.md first, then current workspace checkpoint, changelog, test report and package version.
- Verify current main commit, latest Actions jobs and latest Release assets before editing.
- Continue from workspace/; never rebuild completed features or ask the user to upload ZIPs.
- User cannot install/use npm locally on Windows. Run validation through GitHub Actions with Node.js 22+.
- Every meaningful batch: add regression tests, update checkpoint/report, commit, wait for all checks to finish, verify ZIP + SHA-256 backup.
- Never claim a running check passed. Keep Hebrew updates concise and work in large end-to-end batches.
