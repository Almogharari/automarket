# AutoMarket — Project Checkpoint

Last verified: 2026-12-26
Repository: Almogharari/automarket
Branch: main
Canonical editable source: workspace/
Application version: v4.9.70
Latest validated application commit: 9876beba1eabe007ef147b1d92d1a53e1dd0bf4e

## Current verified state
- GitHub Actions automatic backup #355: SUCCESS; workspace reconstruction, validation, production-container smoke test, source persistence, permanent release and secondary artifact upload all passed.
- Full validation: **248 tests passed, 0 failed, 0 skipped**.
- Mobile WebKit workflow #110: SUCCESS; iPhone 13 emulation, 320px viewport, Hebrew RTL, desktop layout, no JavaScript errors, accessible names for buttons/fields/dialogs/links, image alt attributes, page title and main landmark all passed.
- Latest permanent backup: https://github.com/Almogharari/automarket/releases/tag/backup-355-9876beb
- Release assets: AutoMarket_v4_9_70_workspace.zip (4,452,730 bytes) and SHA-256 sidecar.
- ZIP SHA-256: 4b68f76e3d1c6b42e713dd92411c70587796356717d6489e9ba18a65dea61aac
- Expanded WebKit accessibility checks to cover visible links, image alt attributes, page title and exactly one main landmark. Existing mobile/desktop layout and JS-error checks remain green.
- Optional S3-compatible encrypted off-site backup is implemented and mock-tested only; no paid storage has been provisioned and no live remote restore has been performed.

## Cost decision
- Continue development and validation through GitHub Actions without paid hosting or object storage.
- Do not create paid accounts, provision services, deploy publicly or incur charges without explicit approval.
- GitHub source releases do not back up future live customer data/photos.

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
