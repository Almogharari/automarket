# AutoMarket

Professional Israeli vehicle classifieds marketplace.

## Canonical source and backups

The `workspace/` directory on `main` is the canonical editable source. Every push runs validation and publishes a versioned GitHub Release with a SHA-256-verified workspace ZIP. Live customer data and uploaded photos require separate production backups.

Latest verified release: [backup-431-db5e3ba](https://github.com/Almogharari/automarket/releases/tag/backup-431-db5e3ba).

## Verified quality checks

- 267 automated tests passed, 0 failed (GitHub Actions #431).
- WebKit mobile/desktop checks passed (workflow #185): iPhone 13 emulation, narrow 320px viewport, Hebrew RTL, search input, desktop layout and no uncaught JavaScript errors.
- Production environment preflight: `workspace/scripts/production-preflight.mjs`.
- Deployment guide: `workspace/PRODUCTION_READINESS.md`.

## Product direction

Hebrew-first RTL marketplace for Israeli vehicles, not a CRM. Keep seller tools simple; distinguish seller claims from independently verified facts; asking prices are not transaction prices. Future iOS and Android apps should reuse the same backend/API where practical.

## Remaining before launch

A physical iPhone/Safari pass and a real production deployment remain pending. Hosting provider, domain, durable storage, production secrets, payment provider and outbound email/SMS provider have not been selected or configured.
