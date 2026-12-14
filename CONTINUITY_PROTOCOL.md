# AutoMarket Continuity Protocol

## Start of every development session

1. Read this file and `PROJECT_CHECKPOINT.md`.
2. Inspect the current GitHub repository state and latest commit before editing.
3. Treat the repository as the source of truth only for content that is actually present and verified.
4. Do not rely on temporary runtime files, old chat claims, preview HTML, or checksum sidecars as substitutes for a complete source workspace.
5. If the complete source workspace is absent, state that blocker and recover/import the newest verified full workspace before feature work.

## After each meaningful development batch

1. Update application source, tests, and relevant documentation together.
2. Update `PROJECT_CHECKPOINT.md` with completed work, remaining work, and verification evidence.
3. Commit the batch to Git with a descriptive message.
4. Run the validation commands defined by the actual project package scripts.
5. Run the project's documented backup command, if present, and calculate/record SHA-256.
6. Upload the versioned workspace ZIP and checksum to the project Library when supported.
7. Report only verified outcomes. Distinguish completed, failed, blocked, and not-run items.

## Safety rules

- Never overwrite or replace a newer source tree with an older archive.
- Never reconstruct source code from a visual preview and call it the original workspace.
- Never invent test results, commit hashes, backup paths, or version numbers.
- Keep secrets, API keys, credentials, and private customer data out of Git.
- Keep the product a vehicle classifieds marketplace; do not expand it into a CRM.
