# AutoMarket — Project Checkpoint

Last verified: 2026-12-27
Repository: Almogharari/automarket
Branch: main
Canonical editable source: workspace/
Application version: v4.9.70
Latest validated application commit: b3fc0a5aaaa60cee7f2820c6615370b035093552

## Current verified state
- Latest source change in progress: seller bulk actions now validate selection status before enabling operations; awaiting GitHub Actions.
- Previous successful baseline: backup #366 and WebKit #121; 250 tests passed, 0 failed, 0 skipped.
- Previous release: https://github.com/Almogharari/automarket/releases/tag/backup-366-b3fc0a5; ZIP SHA-256 `aa5f4e2c30480eed138da9bbaa0d654311f61f4f63b9f22e4f8f1d19b1b1e49d`.

- GitHub Actions automatic backup #364: SUCCESS; workspace reconstruction, validation, production-container smoke test, source persistence, permanent release and secondary artifact upload all passed.
- Full validation: **248 tests passed, 0 failed, 0 skipped**.
- Mobile WebKit workflow #119: SUCCESS; iPhone 13 emulation, 320px viewport, Hebrew RTL, desktop layout, no JavaScript errors, accessible names for buttons/fields/dialogs/links, image alt attributes, page title and main landmark all passed.
- Latest permanent backup: https://github.com/Almogharari/automarket/releases/tag/backup-364-853638a
- Release assets: AutoMarket_v4_9_70_workspace.zip (4,459,136 bytes) and SHA-256 sidecar.
- ZIP SHA-256: 2cab09cc54e0413685883cc24646a53b197baf64da2a81fb63e2eb88ab70b544
- Fixed initial-load ordering so shareable buyer filters are restored before the first listing request; kept the v4.9.70 preview byte-identical to the served UI.
- Buyer saved-vehicles view now distinguishes a truly empty favorites list from a search/filter with no matches, with direct recovery actions; regression suite increased to 249 tests.
- WebKit #114 now exercises search URL creation, invalid range rejection, budget shortcut activation/deactivation, SUV category selection and filter restoration after reload.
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
