# AutoMarket — Project Checkpoint

Last verified: 2026-12-15
Repository: https://github.com/Almogharari/automarket
Default branch: main

## Verified state

- The connected GitHub account is `Almogharari`; the private repository is accessible with read/write permissions.
- GitHub `main` contains continuity/product documentation and the file `AutoMarket_v4_9_48_workspace.zip` (5,183,041 bytes; Git blob SHA `d73d511c5cdeb5003a8f390a847985cd6cad6aa5`).
- The GitHub archive file is present, but its binary contents have not yet been downloaded and checked. Its SHA-256, ZIP integrity, embedded version, Git state and tests are therefore **not yet verified**.
- A v4.9.48 SHA-256 sidecar exists in the ChatGPT Library with expected hash `f517cb39e0edcce823d0e97223c20741b917504617f3b4afd499f78310df6087`; it has not yet been compared with the GitHub archive bytes.
- The latest full archive actually present in the ChatGPT Library and fully verified is v4.9.43. Its matching SHA-256 was `03438ab10532feb50e8ee043aca9ea6debdebcc9041ad54199d95adef2afe7fa`, its ZIP integrity passed, and its baseline validation passed with 202 tests.
- A separate local continuation from v4.9.43 produced v4.9.44, commit `2d238cd772d20f12e23f3e5478e09e4f1c2ab0c4`. Its validation passed with 204 tests and its local backup passed clean-restore verification (SHA-256 `3ae924959c0dc95aabbc02e43c8fdbbca10908a3070c8001d8dab8946ad1a343`). This v4.9.44 work is based on the older v4.9.43 source and must **not** be merged into or treated as a replacement for v4.9.48 until v4.9.48 has been recovered and compared.
- The v4.9.44 ZIP upload to ChatGPT Library failed because the Library storage limit was reached. Its checksum, preview and handoff documents were uploaded, but the ZIP itself was not. No old Library files were deleted or overwritten.
- GitHub `main` currently contains documentation and the v4.9.48 archive, not the complete extracted application source tree. A temporary verification workflow was added; no Actions run was returned, so it has not verified the archive.

## Product requirements to preserve

1. Build a professional Israeli vehicle classifieds marketplace, not a CRM.
2. Hebrew-first, RTL, mobile-first, polished and simple UX.
3. Support vehicle discovery, filters, listing details, seller contact, account area, and listing management.
4. Dealer accounts manage business details and vehicle ads only; avoid complex employee management.
5. Package quotas:
   - Private: 5 listings, 1 user.
   - Basic business: 15 listings, 2 users.
   - Advanced business: 30 listings, 5 users.
   - Premium business: 50 listings, 10 users.
6. Revenue options: advertising and promoted listings.
7. Nearby vehicle inspection centers are a future location-based feature.
8. Levy Yitzhak valuation may be used only with a lawful, reliable data source or permission.
9. Do not present asking prices as completed sale prices or seller claims as verified facts.
10. After the website is complete, plan iOS/Android apps reusing the backend/API where practical. Do not divert current work from completing the website.

## Recovery blocker

Recover the actual v4.9.48 ZIP bytes from the GitHub repository, compare them with the Library sidecar SHA-256, inspect the embedded manifest and Git history, extract into a fresh directory, and run the project's own validation. Do not continue product feature work from v4.9.43/v4.9.44 while the newer archive remains unverified.

## Required verification after source import

- Verify archive SHA-256 and ZIP integrity before extraction.
- Inspect package scripts, manifest, project structure, checkpoint, changelog, test report and Git history.
- Run the full validation/test/build commands defined by the imported workspace.
- Record exact command results, commit SHA, workspace version, backup filename and SHA-256.
- Do not claim tests passed unless their output was observed.


## Recovery verification update — 2026-12-15 (authoritative latest check)

The older recovery notes above describe an earlier checkpoint and are superseded by this dated update where they conflict.

- The newest complete workspace archive found in the ChatGPT Library is `AutoMarket_v4_9_49_workspace.zip` (5,524,503 bytes).
- Its SHA-256 was independently computed as `e2093780a35740c28b038f5918a8ebc7f4450db620373b3f5c6991adc0085746` and matched the Library checksum sidecar.
- ZIP integrity passed; the archive was extracted into a clean working directory. The extracted Git worktree reported clean status at commit `dd1e1ac` (`Record v4.9.49 validation and backup status`).
- A fresh `npm run validate` was executed on Node.js v22.16.0: doctor 5 pass / 1 expected warning (.env absent by design), UI check passed (3 inline scripts, 193 unique IDs), continuity check passed (12 handoff artifacts), and tests passed (192 passed, 0 failed, 0 skipped).
- The expected warning is that a local `.env` file is absent; create it from `.env.example` only when configuring a local runtime. No secrets are included in the archive.
- The ChatGPT Library also contains a v4.9.50 checksum sidecar, but no matching v4.9.50 ZIP was found. v4.9.50 is therefore not a recovered or verified workspace.
- GitHub `main` remains at the earlier repository state and its archive/source have not been validated as v4.9.49. This recovery branch records the verified state; it does not claim that the full v4.9.49 source archive has been uploaded to GitHub.
- No production deployment, live integrations, or real iPhone/Safari browser test was performed as part of this verification.

### Next required action

Import the complete v4.9.49 source tree and its tests into GitHub from the verified ZIP, preserving the existing repository history. Until that import is completed and read back, the Library ZIP remains the verified full-workspace backup and GitHub is not yet a complete v4.9.49 source backup.
