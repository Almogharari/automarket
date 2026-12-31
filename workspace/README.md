## Latest verified development batch — v4.9.73
- Confirmed logout-all revokes only the authenticated account's sessions and preserves other users' active sessions.
- GitHub Actions backup #433: **268 tests passed, 0 failed, 0 skipped**; production container, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #187: **PASS** — iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught page errors.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-433-f40960e
- ZIP SHA-256: `4bd806faa64a706adb74d90bfde93adde30d219db8155b47eb55f2ad6c433567`.

# AutoMarket v4.9.71

Hebrew-first RTL vehicle classifieds marketplace for Israel. Canonical editable source: this `workspace/` directory on GitHub `main`.

## Latest verified development batch — 2026-12-27

- Seller inventory cards explain the next action for published, pending-review, needs-changes, rejected, paused and sold listings. Correction-required listings have a direct edit/resubmit action; rejected listings direct sellers to create a corrected new listing; pending review explains that no action is required.
- GitHub Actions backup #376: **256 tests passed, 0 failed, 0 skipped**; doctor 5 passed with one expected missing-local-.env warning; production container health, persistent SQLite/uploads, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #130: **PASS** — iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught JavaScript errors.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-376-30980f7
- ZIP SHA-256: `5703b66ea3cfbe62ae233c57a95f04e5d6b7e8dfa52d772dfec9108ae7c0d7ec`.

## Current verified state

- Source commit: `30980f7f5e2f801ce5399c1e870ef1149d46d558`.
- GitHub Actions backup #376: **256 tests passed, 0 failed, 0 skipped**; doctor 5 passed with one expected missing-local-.env warning; production container health, persistent SQLite/uploads, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #130: **PASS** — iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught JavaScript errors.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-376-30980f7
- ZIP SHA-256: `5703b66ea3cfbe62ae233c57a95f04e5d6b7e8dfa52d772dfec9108ae7c0d7ec`.

- Seller publishing status guidance is covered by four new regression tests. The standalone preview is byte-identical to the served UI.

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


## Latest verified development batch — 2026-12-31 — v4.9.73

- Listing-report prompt cancellation no longer submits the first reason accidentally. The visible buyer report flow verifies cancellation, valid submission and admin resolution.
- WebKit #309: PASS. Backup #559: **286 tests passed, 0 failed, 0 skipped**; doctor 5 passed with 1 expected missing-local-.env warning; UI/continuity, production container, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup: [backup-559-ef0bb85](https://github.com/Almogharari/automarket/releases/tag/backup-559-ef0bb85).
- ZIP SHA-256: `a0f1df8afb6b23f124f93edec0003ba1aa80e02cbfa33309e4c11dc00c0d6f4b`.
