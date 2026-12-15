# AutoMarket recovery status — 2026-12-15

## Latest verified release

- Source baseline: v4.9.49 Library workspace ZIP.
- SHA-256: e2093780a35740c28b038f5918a8ebc7f4450db620373b3f5c6991adc0085746; matched the Library sidecar.
- ZIP integrity: PASS.
- Restored Git HEAD: dd1e1acd4c9f725146983a1e0a863a0afadffcc8; working tree clean.
- Baseline npm run validate: PASS; 192 tests passed, 0 failed.

## v4.9.51 continuation

- Corrected the stale fixed 2027 browser-side maximum on both vehicle-year fields. The new-listing and seller-edit forms now calculate current year + 1 at runtime.
- Added a regression test executing the real page script against a simulated 2027 date.
- npm run validate: PASS; 193 tests passed, 0 failed, 0 skipped. Doctor 5 pass / 1 expected missing-local-.env warning; UI and continuity checks pass.
- Commit: 4aadf437d3d454fa8b895490cff70436e54ce53a.
- Backup: AutoMarket_v4_9_51_workspace.zip.
- SHA-256: d1c251ea24d4513b2ca81350b546533631cca5697f54089f4e85dfc1e10e1e41.
- ZIP integrity, clean restore, embedded manifest, commit identity, restored clean Git tree and preview/source identity: PASS.
- ChatGPT Library upload was rate-limited and could not be completed in this session. The archive is generated in the current continuation workspace and is available as a chat attachment/link; it is not yet a durable Library upload.

## GitHub status

- Repository Almogharari/automarket is public.
- GitHub main still contains v4.9.48 archive and documentation, not v4.9.51 source.
- The existing v4.9.48 GitHub Actions workflow succeeded, but validates only v4.9.48.
- v4.9.50 checksum-only artifact exists in Library, expected hash 0109b97f987b0e2ed30bd2a6fcd36b2547e1c5e9117db4c097a877555b0ea3f1; matching ZIP was not available and was not treated as source.
