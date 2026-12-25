# AutoMarket — Production readiness

Last reviewed: 2026-12-24  
Canonical source: `workspace/` on GitHub `main`.

## Runtime requirements

- Node.js 22 or newer; no external runtime packages are required by the application.
- Run the app from the `workspace/` directory with `NODE_ENV=production`.
- Set `PORT`, `ADMIN_TOKEN`, `AUTOMARKET_DB` and `AUTOMARKET_UPLOAD_DIR`.
- Use an unpredictable `ADMIN_TOKEN` with at least 32 characters. Never commit production secrets.
- Set the SQLite database file and upload directory to absolute paths on durable mounted storage. The application stores uploaded photos separately from the database.
- Terminate HTTPS at the hosting platform or a trusted reverse proxy. Production session cookies set the `Secure` attribute.
- If TLS terminates at a reverse proxy, set `TRUST_PROXY=1` only when the proxy is trusted, blocks direct public access to the Node service, and overwrites/strips client-supplied `X-Forwarded-Proto`. AutoMarket then checks both host and forwarded scheme for Origin validation. Without this setting, the application uses the direct socket's TLS state.
- Run `node scripts/production-preflight.mjs` before starting the service. It checks runtime version, production mode, secret strength, port, absolute storage paths and write access.

Example environment (replace paths and secret with platform-specific values):

```env
NODE_ENV=production
PORT=8787
ADMIN_TOKEN=<unique-random-secret-at-least-32-characters>
AUTOMARKET_DB=/var/lib/automarket/automarket.sqlite
AUTOMARKET_UPLOAD_DIR=/var/lib/automarket/uploads
# Only behind a trusted TLS-terminating reverse proxy:
# TRUST_PROXY=1
```

## Container deployment (recommended baseline)

The repository includes a production Docker image and Compose definition. From the `workspace/` directory on a Docker host:

1. Install Docker Engine and the Docker Compose plugin; place the service behind a trusted HTTPS reverse proxy.
2. Set `ADMIN_TOKEN` in the host's protected environment or secret manager. Use a unique random value of at least 32 characters; do not put it in source control or a committed `.env` file.
3. Run `docker compose config --quiet` to validate configuration.
4. Run `docker compose up -d --build`.
5. Confirm `docker compose ps` reports the service healthy and `curl http://127.0.0.1:8787/api/health` returns HTTP 200 with version 4.9.70.
6. Configure the HTTPS reverse proxy to forward to `127.0.0.1:8787`; do not expose port 8787 directly to the public internet.
7. Verify login/logout, listing creation, photo upload/retrieval and administrator access through the HTTPS domain.

The container runs as the unprivileged `node` user, uses a read-only root filesystem, drops Linux capabilities and stores SQLite plus uploaded photos in the named persistent volume `automarket-data`. The Compose port is bound to localhost by default. Change that only when a controlled network design requires it.

Example start:

```sh
export ADMIN_TOKEN="$(openssl rand -hex 32)"
docker compose config --quiet
docker compose up -d --build
docker compose ps
curl --fail http://127.0.0.1:8787/api/health
```

Keep the generated secret in the hosting platform's secret manager; do not paste it into GitHub, chat, or support logs. The Compose file requires the variable and will refuse to start without it.

## Deployment sequence

1. Provision a Node.js 22+ service and a durable volume.
2. Mount the volume and set both storage paths to it. Keep the SQLite database and uploads on the same durable volume unless a tested backup/restore design is provided.
3. Add production environment variables through the hosting provider's secret/configuration interface.
4. Run `node scripts/production-preflight.mjs`.
5. Start with `npm start` from `workspace/`.
6. Verify `GET /api/health` returns HTTP 200 and the expected release version.
7. Verify HTTPS, login/logout cookie behavior, listing creation, photo upload and photo retrieval on the deployed domain.
8. Configure provider-level monitoring, alerts and automated snapshots for the live database and uploaded photos.

## Backups and recovery

GitHub Releases back up source code and tests; they do **not** back up live customer records or uploaded photos. The Compose file now includes an optional encrypted live-data backup service:

- Set `AUTOMARKET_BACKUP_KEY` to a unique random secret of at least 32 characters; keep it in the host's secret manager, separate from GitHub and the backup volume.
- The backup script requires a stopped application, checkpoints SQLite WAL, verifies database integrity, encrypts the database and all uploaded photos with AES-256-GCM, and authenticates its manifest.
- Default retention is 14 local snapshots in the separate `automarket-backups` Docker volume.
- Run `scripts/backup-live-data.sh` on the Docker host. It validates the encryption key and Compose configuration before stopping the service, then uses an EXIT trap to restart the app if it was running—even if backup fails. If the app was already stopped, its state is preserved.
- Optional off-site publishing is built into the encrypted backup command for AWS S3 and S3-compatible object storage. Configure `AUTOMARKET_OFFSITE_BUCKET`, `AUTOMARKET_OFFSITE_ACCESS_KEY_ID`, `AUTOMARKET_OFFSITE_SECRET_ACCESS_KEY`, optional `AUTOMARKET_OFFSITE_ENDPOINT`, `AUTOMARKET_OFFSITE_REGION` and `AUTOMARKET_OFFSITE_PREFIX` in the host's secret manager. The backup container alone receives these credentials; the application container does not.
- Off-site objects contain the already AES-256-GCM-encrypted files. The authenticated `manifest.json` is uploaded last, so its presence identifies a complete snapshot. Remote uploads require HTTPS; incomplete credentials or upload failures fail the backup command while preserving the local encrypted snapshot and allowing the wrapper to restart the app.
- Configure bucket versioning and a lifecycle retention rule at the provider. The uploader intentionally does not delete remote objects. To restore, download the complete snapshot prefix to an empty local directory, then use `scripts/restore-live-data.mjs` with the existing restore confirmation and encryption key.
- Without credentials, backups remain encrypted locally only; this feature does not itself provision a bucket, schedule hosting jobs or verify provider-side retention.
- Restore with `scripts/restore-live-data.mjs` into a new empty database/upload target. It requires `AUTOMARKET_RESTORE_CONFIRM=YES`, validates AES-GCM authentication, SHA-256 hashes, SQLite integrity and foreign keys, and refuses to overwrite existing data.
- Test a full restore regularly and verify login, listing details and photo retrieval. Never lose the backup encryption key.

Production backup/restore tests cover encryption, manifest authentication, wrong-key rejection, database integrity, uploaded photo recovery and explicit confirmation guards.

## External services and current limitations

- The government vehicle registry connector uses public data resources and has optional resource-ID overrides.
- Payment/billing is not connected (`billing_status: not_connected`). Do not collect payment or represent packages as paid subscriptions until a payment provider, webhook verification, reconciliation and refund handling are implemented.
- Outbound email/SMS delivery is not connected. Current in-app notifications do not prove external delivery.
- No hosting provider, production domain, persistent volume, monitoring account or production secrets have been selected/provided. Therefore production deployment and live third-party integration are not yet performed.

## Mobile verification

The separate GitHub Actions WebKit workflow performs automated iPhone-sized WebKit emulation, RTL, search input, narrow viewport and desktop overflow checks. This is useful browser automation but is **not a physical iPhone/Safari test**. A final real-device pass still needs a deployed HTTPS URL and access to an iPhone.


## Live-data backup and recovery requirements

The named Docker volume contains both `automarket.sqlite` (including its SQLite WAL state) and uploaded photos. GitHub source ZIPs do not include this volume.

Before accepting real users:
- Configure encrypted, access-controlled, off-host backups/snapshots for the complete `automarket-data` volume. Retain multiple restore points and restrict access to the smallest operational group.
- For a filesystem-level volume archive/snapshot, stop the service cleanly first (`docker compose stop automarket`), snapshot/archive the entire volume, then restart it (`docker compose start automarket`). This avoids copying a live SQLite database without its coordinated WAL state.
- Automate the stop/snapshot/restart operation in the hosting platform or use a tested SQLite online-backup procedure; do not rely on manual snapshots.
- Test restoring the database and uploads together into a separate volume and verify account login, listing details and image retrieval before treating the backup as valid.
- Never store production secrets in the data backup or GitHub source release. Encrypt backups at rest and in transit.

Verified application validation: GitHub Actions #325 — 241 tests passed, 0 failed, 0 skipped; five backup-wrapper scenarios, Docker Compose configuration, production container health, persistent SQLite/upload storage, Bash syntax, backup ZIP integrity and clean restore passed. Mobile WebKit workflow #99 passed, including container initialization, Node/WebKit verification, Playwright installation and mobile/desktop browser checks. Automatic source backup #343 — SUCCESS; all seven substantive steps passed, including reconstruction/validation/package and production-container smoke test. Release: [backup-343-eacfb2f](https://github.com/Almogharari/automarket/releases/tag/backup-343-eacfb2f), with workspace ZIP and SHA-256 sidecar. These checks validate the application package and automated browser emulation, not a real hosting provider, public HTTPS deployment or physical iPhone/Safari acceptance.
