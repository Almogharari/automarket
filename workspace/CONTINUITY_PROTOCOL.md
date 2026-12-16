# AutoMarket — continuity and recovery protocol

## Single source of truth
- The public GitHub repository `Almogharari/automarket`, branch `main`, and its `workspace/` directory are the canonical source of truth.
- The latest successful GitHub Release backup is the durable, versioned recovery archive. Its ZIP and SHA-256 sidecar must match the workspace validated in that run.
- ChatGPT Library copies are optional secondary copies, not the canonical source. Temporary runtime files and chat history are never authoritative.
- `workspace/PROJECT_CHECKPOINT.md`, `CHANGELOG.md`, `TEST_REPORT.md`, `package.json`, server version strings, preview and tests must describe the same actual source.

## Mandatory workflow after every meaningful development batch
1. Read the current `main/workspace/` source and checkpoint before changing code.
2. Make changes only inside `workspace/` unless changing repository automation or root-level documentation.
3. Add regression tests for changed behavior. Do not report a feature as complete until its code and tests exist.
4. Run `npm run validate` from `workspace/` using Node.js 22 or newer. Record real output, warnings and anything not run.
5. Update `CHANGELOG.md`, `PROJECT_CHECKPOINT.md`, `TEST_REPORT.md`, and relevant README/version metadata when appropriate.
6. Commit source changes to GitHub `main`. Do not ask the user to upload ZIP files.
7. GitHub Actions automatically validates the workspace, runs `npm run backup` and `npm run verify-backup`, persists the validated workspace to `main/workspace/`, and publishes a permanent GitHub Release with the ZIP and SHA-256 sidecar.
8. Verify the workflow run completed successfully and the Release contains both assets before reporting the backup as complete.

## Recovery at the start of a new chat
1. Read this protocol and the root `PROJECT_CHECKPOINT.md` from GitHub `main`.
2. Inspect the latest successful GitHub Actions run and matching GitHub Release.
3. Verify the release ZIP and SHA-256 asset exist; use repository `workspace/` as the editable source.
4. Read `workspace/PROJECT_CHECKPOINT.md`, `CHANGELOG.md`, `TEST_REPORT.md` and relevant Git history.
5. Run `npm run validate` before continuing.
6. If the latest source commit has no successful validation and backup, treat it as pending, not as a verified release.

## Backup naming
The workspace package version determines the archive name: `AutoMarket_v<version_with_underscores>_workspace.zip`. GitHub Release tags are unique run-based identifiers. Never overwrite an earlier release archive or reuse an existing release tag.

## Product constraints
AutoMarket remains a focused Israeli car classifieds marketplace, not a CRM. Preserve package limits and product constraints in `PROJECT_CHECKPOINT.md`. Seller claims must remain clearly distinct from independently verified information.

## Honest limitations
The backup workflow preserves committed source and validates it, but does not deploy the site, provide production hosting, or prove real-device/browser acceptance. Secrets and local `.env` files are intentionally excluded from archives. No feature or backend change may be claimed unless it exists in the committed workspace and has supporting tests.
