# AutoMarket recovery notes

## Source of truth
This workspace was restored from the user's available Library archive:
`AutoMarket_v4_9_14_workspace.zip`

The ZIP's internal directory is named `AutoMarket_v4_9_13`, but the package metadata and project documents consistently identify the source code as v4.9.14. The recovered original is kept unchanged in the recovery directory; this v4.9.15 workspace is a separate working copy.

## What was restored
The complete v4.9.14 workspace contents: application source, server, tests, scripts, docs, sample environment file and included preview files.

## What was reconstructed
The search-history scroll restoration change is reimplemented in source and covered by a regression test. It is the only newly reconstructed code change in this recovery release.

## What was not recoverable as source
The later assistant-reported v4.9.16–v4.9.23 source revisions were not present in the available archive. Conversation history can preserve feature requests and descriptions, but it does not recreate missing source bytes. No claim is made that those revisions have been restored.

## Recovery discipline
- Keep this file with the project.
- After each substantial development batch, update CHANGELOG, PROJECT_CHECKPOINT and TEST_REPORT.
- Create and verify a workspace ZIP at every milestone.
- Do not report a version or test count unless the corresponding source and test run exist.

## 2026-12-13 — v4.9.28 continuity repair
- Retrieved the complete v4.9.27 workspace ZIP from the Library (it was present; earlier listing/search attempts had missed it).
- Verified the archive SHA-256 against the Library sidecar and verified ZIP integrity before extraction.
- Revalidated the restored source: 180 tests passed, 0 failed.
- Implemented the previously documented but missing `npm run continuity-check` command and included it in `npm run validate`.
- No claims are made about real-device testing, external services or production deployment.


## 2026-12-13 — v4.9.29 product stabilization
- Retrieved and verified the newest Library workspace archive (v4.9.28) by matching its SHA-256 sidecar and checking ZIP integrity.
- Extracted into a fresh directory; baseline validation passed (181 tests, 0 failed).
- Simplified the account navigation without removing functionality: three core seller actions stay visible and secondary account tools are collapsed.
- Fixed photo-upload progress and partial-success messages that previously displayed literal `${...}` placeholders.
- Added regression tests and updated the checkpoint/changelog/README/test report. Backup and final validation pending.


## 2026-12-14 — v4.9.44 recovery and development

- The newest complete Library workspace archive found was v4.9.33. Its SHA-256 matched the available sidecar and `unzip -tq` passed.
- Library also contained v4.9.43 preview and checksum artifacts, but no v4.9.43 workspace ZIP. The checksum alone cannot restore source bytes.
- Restored v4.9.33 into a fresh directory and ran `npm run validate` before changes: 187 tests passed, 0 failed, 0 skipped; doctor 5 passed with one expected missing-`.env` warning; UI and continuity checks passed.
- Rebuilt account-isolated seller draft autosave behavior from source and added regression tests.
- This recovery does not claim that the missing v4.9.34–v4.9.43 source changes have been reconstructed.
