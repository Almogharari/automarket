# AutoMarket recovery status — 2026-12-15

## Verified Library baseline

- Latest full workspace ZIP in ChatGPT Library: `AutoMarket_v4_9_43_workspace.zip`.
- Size: 6,607,144 bytes.
- Matching Library SHA-256: `03438ab10532feb50e8ee043aca9ea6debdebcc9041ad54199d95adef2afe7fa`; matched the archive bytes.
- ZIP integrity: PASS.
- Embedded package version: 4.9.43.
- Embedded source Git commit: `388f31b71fa5dbedc2d52d1923e2075a9fb26942`.
- Baseline `npm run validate`: PASS; 202 tests passed, 0 failed, 0 skipped; one expected warning because local `.env` is excluded.

## Newer v4.9.48 archive discovered in GitHub

- Private repository: `Almogharari/automarket`, default branch `main`.
- Exact file: `AutoMarket_v4_9_48_workspace.zip`.
- GitHub reports size 5,183,041 bytes and blob SHA `d73d511c5cdeb5003a8f390a847985cd6cad6aa5`.
- ChatGPT Library contains a same-name SHA-256 sidecar with expected value `f517cb39e0edcce823d0e97223c20741b917504617f3b4afd499f78310df6087`.
- The binary archive has not yet been materialized locally; SHA-256 comparison, ZIP integrity, embedded manifest, clean restore and tests remain pending.
- The connected GitHub file-fetch actions can read text and metadata but did not provide the binary ZIP bytes. A temporary GitHub Actions verification workflow was added, but the repository returned no workflow runs. No validation is claimed for v4.9.48.

## Separate v4.9.44 continuation from the older baseline

- A small fix was implemented on the verified v4.9.43 source: new-listing and seller-edit year limits now advance automatically to the current calendar year plus one, matching server validation.
- Local commit: `2d238cd772d20f12e23f3e5478e09e4f1c2ab0c4`.
- `npm run validate`: PASS; 204 tests passed, 0 failed, 0 skipped; one expected missing-`.env` warning.
- `npm run backup` and `npm run verify-backup`: PASS; clean restore, manifest, Git tree and preview/source identity passed.
- Local archive SHA-256: `3ae924959c0dc95aabbc02e43c8fdbbca10908a3070c8001d8dab8946ad1a343`.
- ChatGPT Library rejected the v4.9.44 ZIP upload due to storage quota. Its checksum, preview and handoff documents were uploaded, but not the ZIP.
- This v4.9.44 work is not merged into GitHub and must not replace the newer v4.9.48 source.

## Current safe next step

Obtain the exact v4.9.48 ZIP bytes from the GitHub repository, verify against the sidecar, restore into a fresh directory, inspect its own checkpoint and Git history, then run its validation. Only after that comparison should the v4.9.44 fix be cherry-picked or reimplemented if it is still needed.
