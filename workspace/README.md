# AutoMarket v4.9.70

Hebrew-first RTL vehicle classifieds marketplace for Israel. The canonical editable source is this `workspace/` directory on GitHub `main`.

## Current verified state

- Latest verified source baseline: v4.9.70.
- GitHub Actions #325: **241 tests passed, 0 failed, 0 skipped**; doctor, UI, continuity, five backup-wrapper scenarios, production Docker smoke test and persistent SQLite/upload storage passed. One expected warning: local `.env` is intentionally absent.
- Mobile WebKit workflow #83: PASS — iPhone 13 emulation, 320px viewport, Hebrew RTL, search, desktop layout and no uncaught JavaScript errors.
- Latest verified permanent backup: [backup-334-09af6f9](https://github.com/Almogharari/automarket/releases/tag/backup-334-09af6f9) (workspace ZIP and SHA-256 sidecar).
- Backup SHA-256: `fc237f887092f1417050e122c812eff36bc05110d18056d5e3d42dcc7b91bf22`.
- Latest input-hardening change: malformed favorite listing IDs are rejected with HTTP 400 before database lookup; regression coverage confirms no favorite is written.

## Production container

A hardened Docker deployment is included:

- `Dockerfile` runs the app as the unprivileged Node user on Node.js 22.
- `docker-compose.yml` keeps SQLite and uploaded photos together in the named `automarket-data` volume, uses a read-only container filesystem, drops Linux capabilities and exposes the app only on localhost for a trusted HTTPS reverse proxy.
- Set `ADMIN_TOKEN` in the deployment environment, then run `docker compose up -d --build`.
- The GitHub backup workflow builds the image and tests startup, health and persistent storage on every main-branch update.

See `PRODUCTION_READINESS.md` for deployment and live-data backup requirements.

## Encrypted live-data backups

Source-code releases do not contain customer records or uploaded car photos. The optional Compose backup service now creates encrypted snapshots of both:

- SQLite database, after a WAL checkpoint and integrity check.
- Every uploaded photo, with its relative path and SHA-256 digest.

Snapshots use AES-256-GCM per file, a scrypt-derived key, and an authenticated manifest. The backup script refuses to run unless the application has been stopped and `AUTOMARKET_BACKUP_QUIESCED=YES` is set by the Compose backup profile. Default local retention is 14 snapshots.

Set `AUTOMARKET_BACKUP_KEY` to a unique random secret of at least 32 characters. Store it in the hosting provider's secret manager, separately from both the app and the backup volume. If this key is lost, encrypted backups cannot be restored.

Example scheduled/manual backup on the Docker host:

```sh
export AUTOMARKET_BACKUP_KEY="$(openssl rand -hex 32)" # store this in your secret manager
scripts/backup-live-data.sh
```

The wrapper validates the key and Compose configuration before stopping anything. If the app was running, it always attempts to restart it—even when the backup fails—and reports a restart failure explicitly. If the app was already stopped, it leaves it stopped.

The `automarket-backups` volume is a separate local Docker volume, not an off-site backup. Before accepting real customer data, configure a scheduled encrypted copy of completed snapshots to an independent object-storage account or a different host, with access controls and lifecycle retention. Test a restore regularly.

Restore is deliberately non-destructive: `scripts/restore-live-data.mjs` requires `AUTOMARKET_RESTORE_CONFIRM=YES`, a valid backup key, and an absent database plus an absent/empty upload target. Restore into a new empty data volume first, verify the restored app and photos, and only then promote that volume. It refuses to overwrite an existing database or non-empty upload directory.

The test suite exercises encrypted backup creation, manifest and file integrity, SQLite integrity, photo restoration, wrong-key rejection and explicit confirmation guards.


## Local development

- Node.js 22+ is required.
- `npm start` starts the server.
- `npm run validate` runs doctor, UI syntax/structure, continuity and the complete test suite.
- `npm run preflight:production` checks the production environment before deployment.
- `npm run backup` creates a versioned workspace ZIP; `npm run verify-backup` verifies it.
- The user's Windows machine does not need local npm for GitHub-based development validation; GitHub Actions runs the checks.

## Product constraints

- Simple Israeli vehicle marketplace, not a CRM.
- Seller business accounts support basic user access only.
- Listing quotas: private 5; business basic 15, advanced 30, premium 50.
- User quotas: private 1; basic 2, advanced 5, premium 10.
- Buyer decides suitability; seller declarations remain distinct from independently verified facts.

## Production limitations

- Production hosting/domain and durable volume have not been selected or provisioned.
- Payment and outbound email/SMS providers are not connected.
- GitHub source backups do not contain live customer data or uploaded photos; production must have independent encrypted backups of both.
- A physical iPhone/Safari acceptance pass remains open; automated WebKit emulation is not a substitute.
- Deployment and external integrations are intentionally not claimed complete until provider access, production secrets and explicit deployment approval are available.

See `PRODUCTION_READINESS.md` for the deployment sequence and required environment.
