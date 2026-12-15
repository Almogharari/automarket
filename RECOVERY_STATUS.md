# AutoMarket recovery status — 2026-12-15

## Current recovered source
- Workspace baseline: complete v4.9.48 archive already stored in this repository.
- Recovered UI: exact v4.9.52 preview from ChatGPT Library.
- Recovery script overlays the 4.9.52 UI, synchronizes release metadata and tests, validates the workspace, and creates a versioned ZIP plus SHA-256.
- Validation: 194 tests passed, 0 failed, 0 skipped; UI and continuity checks passed. One expected warning: local .env is not present in the clean workspace.
- Recovery boundary: backend/server code is the v4.9.48 source baseline. No later backend changes are claimed.

## GitHub automation
- Every push to main runs the recovery and validation workflow.
- The workflow publishes a permanent GitHub Release containing the assembled full workspace ZIP and SHA-256 checksum.
- A 90-day Actions artifact is also retained as a secondary copy.
- The user does not need to upload each new ZIP manually. Future source changes should be committed to this repository; the workflow rebuilds and publishes the backup.
