# AutoMarket v4.9.71

Hebrew-first RTL vehicle classifieds marketplace for Israel. Canonical editable source: this `workspace/` directory on GitHub `main`.

## Current development batch — 2026-12-27

- Seller inventory cards explain the next action for published, pending-review, needs-changes, rejected, paused and sold listings.
- Direct correction/resubmission and create-new-listing actions are provided where appropriate.
- Regression validation is pending GitHub Actions; do not treat this batch as verified until all workflows complete.

## Current verified state

- Source commit: `fd10e58d4c955e469ceedd582369ec7a15ea2232`.
- GitHub Actions backup #352: SUCCESS; all seven substantive stages passed.
- Validation: **248 tests passed, 0 failed, 0 skipped**.
- Mobile WebKit #108: PASS — iPhone 13 emulation, 320px viewport, Hebrew RTL, desktop layout, no uncaught JavaScript errors and accessible names for visible buttons, fields and dialogs.
- Latest permanent backup: [backup-352-fd10e58](https://github.com/Almogharari/automarket/releases/tag/backup-352-fd10e58) (workspace ZIP + SHA-256 sidecar).
- ZIP SHA-256: `0ecb147e0a6b69ba8292f37a23f35bb1dd3b3187d72999495cfe1eaf952cc04a`.
- Accessibility fixes: admin token field has an accessible name; seller profile dialog is labelled; WebKit now checks visible control/dialog names.

## No-cost development mode

Continue feature development and automated validation through GitHub Actions. Do not provision paid hosting or object storage, create paid accounts, deploy publicly or incur charges without explicit approval. GitHub source releases do not contain live customer records or uploaded photos.

## Production container

- Node.js 22+ Docker image runs as an unprivileged user.
- Compose uses a read-only root filesystem, drops Linux capabilities, binds localhost by default and keeps SQLite plus uploaded photos in a persistent named volume.
- Production still requires a host, durable volume, HTTPS reverse proxy and secrets; see `PRODUCTION_READINESS.md`.

## Encrypted live-data backups

- Local live-data snapshots encrypt SQLite and uploaded photos with AES-256-GCM and authenticate a manifest.
- Optional AWS Signature V4 publishing supports S3-compatible object storage and uploads the manifest last.
- Remote publishing is implemented and mock-tested only. No real provider, credentials, bucket lifecycle, schedule or remote restore has been configured.
- Keep the backup encryption key separate from the app and backup volume. Never commit production secrets.

## Development

- `npm start` starts the server.
- `npm run validate` runs doctor, UI syntax/structure, continuity and the complete test suite.
- `npm run preflight:production` checks the production environment.
- GitHub Actions runs validation with Node.js 22+; the user's Windows machine does not need local npm.

## Product constraints

- Simple Israeli vehicle marketplace, not a CRM.
- Listing quotas: private 5; business basic 15, advanced 30, premium 50.
- User quotas: private 1; basic 2; advanced 5; premium 10.
- Buyer decides suitability; seller declarations remain distinct from independently verified facts.

## Remaining before launch

- Physical iPhone/Safari acceptance; automated WebKit emulation is not a physical-device test.
- Paid hosting/domain and durable storage, only after explicit approval.
- Real off-site encrypted backup and restore, only after storage provisioning approval.
- Payment and outbound email/SMS integrations are not connected.
