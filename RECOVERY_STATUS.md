# AutoMarket recovery status — 2026-12-16

## Current source and recovery boundary
- The complete v4.9.52 workspace is committed under workspace/ in the public GitHub repository.
- GitHub main/workspace is the canonical editable source; Library ZIP copies are secondary.
- Recovery source: complete v4.9.48 workspace archive plus the exact v4.9.52 preview recovered from ChatGPT Library.
- UI source and standalone preview are byte-identical. Searchable make/model/city pickers are attached to seller edit, and year maximum is current year + 1.
- Backend/server remains the verified v4.9.48 baseline; no later backend changes are claimed.

## Verified validation
- Latest successful workflow: https://github.com/Almogharari/automarket/actions
- npm run validate: 194 tests passed, 0 failed, 0 skipped; UI check and continuity check passed.
- npm run backup and npm run verify-backup passed; ZIP integrity and clean restore passed.
- Latest permanent ZIP and SHA-256 assets: https://github.com/Almogharari/automarket/releases

## Ongoing process
- Every push to main validates workspace/, persists the validated source, creates a new ZIP and SHA-256, and publishes a permanent GitHub Release.
- Future code changes belong under workspace/ and are committed directly to GitHub. The user does not need to upload each version manually.
- A 90-day Actions artifact is a secondary copy; GitHub Release assets are the durable backup.
