# AutoMarket — Project Checkpoint

Last verified: 2026-12-26
Repository: Almogharari/automarket
Branch: main
Canonical editable source: workspace/
Application version: v4.9.70
Verified source commit: fd10e58d4c955e469ceedd582369ec7a15ea2232

## Current verified state
- GitHub Actions automatic backup #352: SUCCESS; reconstruction, validation, production-container smoke test, source persistence, permanent release and secondary artifact upload all passed.
- Full validation: **248 tests passed, 0 failed, 0 skipped**.
- Mobile WebKit workflow #108: SUCCESS; iPhone 13 emulation, 320px viewport, Hebrew RTL, desktop layout, no JavaScript errors and accessible names for visible controls/dialogs passed.
- Latest permanent backup: https://github.com/Almogharari/automarket/releases/tag/backup-352-fd10e58
- Release assets: AutoMarket_v4_9_70_workspace.zip (4,452,786 bytes) and SHA-256 sidecar.
- ZIP SHA-256: 0ecb147e0a6b69ba8292f37a23f35bb1dd3b3187d72999495cfe1eaf952cc04a
- Fixed missing accessible names on the admin token field and seller profile dialog; expanded WebKit smoke checks to detect unnamed visible buttons, fields and dialogs.
- S3-compatible encrypted off-site backup code is implemented and mock-tested, but no paid storage has been provisioned and no real remote upload/restore has been performed.

## Cost decision
- Continue development and validation through GitHub Actions without paid hosting or object storage.
- Do not create paid accounts, provision services, deploy publicly or incur charges without a new explicit approval.
- GitHub source releases are available; they do not back up future live customer data/photos.

## Remaining before launch
1. Physical iPhone/Safari acceptance: forms, menus, photo upload, sign-in and cellular behavior.
2. Choose/provision hosting, domain, durable storage and production secrets; deploy over HTTPS only after explicit approval.
3. If approved later, provision S3-compatible storage, lifecycle retention and scheduled encrypted backups; perform a real remote restore.
4. Connect payment and email/SMS providers; verify webhooks, reconciliation, refunds and delivery.

## Product constraints
Focused Israeli vehicle classifieds marketplace, Hebrew RTL and mobile-first; not a CRM. Package limits: private 5 ads/1 user; basic 15/2; advanced 30/5; premium 50/10. Buyer decides suitability. Seller declarations remain distinct from independently verified facts.

## Continuity rules
- Read CONTINUITY_PROTOCOL.md and CHAT_HANDOFF.md first, then current workspace checkpoint, changelog, test report and package version.
- Verify current main commit, latest Actions jobs and latest Release assets before editing.
- Continue from workspace/; never rebuild completed features or ask the user to upload ZIPs.
- User cannot use npm locally on Windows. Run validation through GitHub Actions with Node.js 22+.
- Every meaningful batch: add regression tests, update checkpoint/report, commit, wait for all checks, verify ZIP + SHA-256 backup.
- Never claim a running check passed. Keep Hebrew updates concise and work in large batches.
