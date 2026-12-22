# AutoMarket — Production readiness

Last reviewed: 2026-12-22  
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

GitHub Releases back up source code and tests; they do **not** back up live customer records or uploaded photos. Configure independent, encrypted, access-controlled snapshots of the durable volume. Test restoration of both the SQLite database and upload directory together. Keep production secrets in the hosting provider, not in source backups.

## External services and current limitations

- The government vehicle registry connector uses public data resources and has optional resource-ID overrides.
- Payment/billing is not connected (`billing_status: not_connected`). Do not collect payment or represent packages as paid subscriptions until a payment provider, webhook verification, reconciliation and refund handling are implemented.
- Outbound email/SMS delivery is not connected. Current in-app notifications do not prove external delivery.
- No hosting provider, production domain, persistent volume, monitoring account or production secrets have been selected/provided. Therefore production deployment and live third-party integration are not yet performed.

## Mobile verification

The separate GitHub Actions WebKit workflow performs automated iPhone-sized WebKit emulation, RTL, search input, narrow viewport and desktop overflow checks. This is useful browser automation but is **not a physical iPhone/Safari test**. A final real-device pass still needs a deployed HTTPS URL and access to an iPhone.
