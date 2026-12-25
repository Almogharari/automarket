# AutoMarket — Project Checkpoint

Last handoff refresh: 2026-12-25
Repository: Almogharari/automarket
Branch: main
Canonical editable source: workspace/
Application version: v4.9.70
Application-code baseline: 438f36d321b65acbc829a455ffe558597764a9e5
Latest handoff/docs commit before this refresh: eacfb2f9bc5128cb9e2547ee2a09eb8e26530c6c

## Verified checks at handoff
- Automatic backup #343: SUCCESS; reconstruction/validation/package, production-container smoke test, workspace persistence, permanent release publication and secondary artifact upload all passed.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-343-eacfb2f
- Assets: AutoMarket_v4_9_70_workspace.zip (4,436,329 bytes) and .sha256 sidecar (99 bytes).
- ZIP SHA-256: d35902447eb1f272836021c3c8dfc0751fce0ddad6929a9a7d70be98ba261399.
- Mobile WebKit workflow #99: SUCCESS; container initialization, checkout, Node/WebKit verification, Playwright install and mobile/desktop browser checks all passed.
- Latest recorded full app test suite: Actions #325 — 241 passed, 0 failed, 0 skipped. Backup #343's reconstruction/validation and production smoke test passed as well.
- Version remains v4.9.70; this handoff refresh is documentation-only.

## Remaining before launch
1. Physical iPhone/Safari acceptance: forms, menus, photo upload, sign-in and cellular network behavior.
2. Choose hosting provider, domain, persistent storage and production secrets; then deploy publicly over HTTPS.
3. Select/connect payment, email and SMS providers; verify webhooks, reconciliation, refunds and delivery.
4. Configure encrypted off-site backups for live customer records and uploaded photos, then test restore.

## Product constraints
Focused Israeli vehicle classifieds marketplace, Hebrew RTL and mobile-first; not a CRM. Package limits: private 5 ads/1 user; basic 15/2; advanced 30/5; premium 50/10. Buyer decides suitability. Seller declarations remain distinct from independently verified facts.

## Continuity rules
- Read CONTINUITY_PROTOCOL.md and CHAT_HANDOFF.md first, then current workspace checkpoint, changelog, test report and package version.
- Verify current main commit, latest Actions jobs and latest Release assets before editing; values above are the verified handoff baseline, not a substitute for live checks.
- Continue from workspace/; never rebuild completed features or ask the user to upload ZIPs.
- User cannot install/use npm locally on Windows. Run validation through GitHub Actions with Node.js 22+.
- Every meaningful batch: add regression tests, update checkpoint/report, commit, wait for all checks to finish, verify ZIP + SHA-256 backup.
- Never claim a running check passed. Keep Hebrew updates concise and work in large end-to-end batches.
