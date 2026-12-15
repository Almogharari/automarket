# AutoMarket — continuity and recovery protocol

## Why this exists
Chat history and a working development filesystem are not a reliable source-control system. A new chat or a reset runtime can lose access to temporary working files. This protocol makes the project recoverable from persistent Library storage and a versioned archive.

## Single source of truth
- The newest verified `AutoMarket_vX_Y_Z_workspace.zip` in the ChatGPT Library is the durable recovery point.
- `PROJECT_CHECKPOINT.md` inside that archive is the handoff record. It must describe the actual code in that same archive, not intended or conversationally claimed work.
- `CHANGELOG.md`, `TEST_REPORT.md`, `package.json`, server version strings, preview and tests must agree on the release version.
- Git history inside the workspace records the actual code changes and commits.

## Mandatory workflow after every meaningful development batch
1. Start by opening the newest Library workspace archive and checking its version and manifest. Never assume a previous chat's temporary path still exists.
2. Restore it into a fresh working directory; never overwrite the last verified archive.
3. Make changes in the restored source tree. Do not report a feature as done until its code and regression test exist.
4. Run `npm run validate`; record the real output, including warnings and any tests not run.
5. Update `CHANGELOG.md`, `PROJECT_CHECKPOINT.md`, `TEST_REPORT.md`, `README.md` and version strings where applicable.
6. Commit the source changes to Git and confirm `git status --porcelain` is empty.
7. Run `npm run backup`; backup creation refuses dirty or untracked changes and embeds the exact clean HEAD commit. It validates again, creates a versioned archive, embeds a SHA-256 manifest and checks archive integrity.
8. Upload the resulting ZIP and `.sha256` file to the ChatGPT Library. This is essential: a file left only in `/mnt/data` is not a durable cross-chat backup.
9. Verify the Library upload result and record its exact path/version in the checkpoint. Only then report the backup as durable.

## Recovery at the start of a new chat
1. Search the Library for `AutoMarket_v*_workspace.zip` and `CONTINUITY_PROTOCOL.md`.
2. Choose the newest archive whose embedded manifest and SHA-256 validate; do not choose based only on a filename.
3. Extract to a new directory, inspect `PROJECT_CHECKPOINT.md`, `CHANGELOG.md`, `TEST_REPORT.md` and Git history.
4. Run `npm run validate` before continuing.
5. Continue from that exact commit and version. If a newer conversational claim has no source/test/archive evidence, treat it as unverified and do not silently invent it.

## Release and backup naming
`AutoMarket_v<package-version>_workspace.zip` and matching `.sha256`. Never overwrite an older release archive. A release number advances only when actual source changes are committed and validated.

## Product constraints
AutoMarket remains a focused Israeli car classifieds marketplace, not a CRM. Preserve the product constraints in `PROJECT_CHECKPOINT.md`.

## Honest limitation
This process greatly reduces loss risk, but cannot guarantee that a temporary runtime or chat transcript will always persist. The durable copy is the versioned archive uploaded to Library; for independent disaster recovery, the user should also download it or keep a copy in their own cloud/Git remote. No external Git remote is configured by this project.
