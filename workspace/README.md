# AutoMarket v4.9.69

Hebrew-first RTL vehicle classifieds marketplace for Israel. The canonical editable source is this `workspace/` directory on GitHub `main`.

## Current verified state

- Latest permanent backup: [backup-291-8f87ced](https://github.com/Almogharari/automarket/releases/tag/backup-277-7b581d6).

- GitHub Actions #291: 228 tests passed, 0 failed; clean ZIP restore and SHA-256 verification passed.
- Mobile WebKit workflow #19: iPhone 13 emulation, 320px viewport, RTL, search field, desktop layout and JavaScript error checks passed.
- Admin API authorization regression tests cover missing and invalid credentials.
- Production preflight and deployment notes: `PRODUCTION_READINESS.md`.

## Local development

- Node.js 22+ is required.
- `npm start` starts the server.
- `npm run validate` runs doctor, UI syntax/structure, continuity and the complete test suite.
- `npm run preflight:production` checks the production environment before deployment.
- `npm run backup` creates a versioned workspace ZIP; `npm run verify-backup` verifies it.

## Product constraints

- Simple Israeli vehicle marketplace, not a CRM.
- Seller business accounts support basic user access only.
- Listing quotas: private 5; business basic 15, advanced 30, premium 50.
- User quotas: private 1; basic 2, advanced 5, premium 10.
- Buyer decides suitability; seller declarations remain distinct from independently verified facts.

## Production limitations

Production hosting/domain and durable volume have not been selected or provisioned. Payment and outbound email/SMS providers are not connected. GitHub source backups do not contain live customer data or uploaded photos; production must have independent encrypted backups of both.
