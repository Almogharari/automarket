# AutoMarket v4.9.70

Hebrew-first RTL vehicle classifieds marketplace for Israel. The canonical editable source is this `workspace/` directory on GitHub `main`.

## Current verified state

- Latest verified source baseline: v4.9.70.
- GitHub Actions #305: **232 tests passed, 0 failed, 0 skipped**; doctor, UI, continuity, production Docker build/startup/health and persistent SQLite/upload storage passed. One expected warning: local `.env` is intentionally absent.
- Mobile WebKit workflow #63: PASS — iPhone 13 emulation, 320px viewport, Hebrew RTL, search, desktop layout and no uncaught JavaScript errors.
- Latest verified permanent backup: [backup-305-5b2ec96](https://github.com/Almogharari/automarket/releases/tag/backup-305-5b2ec96).
- Backup SHA-256: `73287477336cdc588dbda6729983bc28431b58eb22319e9739d6cbcf2f623ec2`.
- Latest input-hardening change: malformed favorite listing IDs are rejected with HTTP 400 before database lookup; regression coverage confirms no favorite is written.

## Production container

A hardened Docker deployment is included:

- `Dockerfile` runs the app as the unprivileged Node user on Node.js 22.
- `docker-compose.yml` keeps SQLite and uploaded photos together in the named `automarket-data` volume, uses a read-only container filesystem, drops Linux capabilities and exposes the app only on localhost for a trusted HTTPS reverse proxy.
- Set `ADMIN_TOKEN` in the deployment environment, then run `docker compose up -d --build`.
- The GitHub backup workflow builds the image and tests startup, health and persistent storage on every main-branch update.

See `PRODUCTION_READINESS.md` for deployment and live-data backup requirements.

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
