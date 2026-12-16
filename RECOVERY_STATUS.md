# AutoMarket recovery status — 2026-12-16

## Current source and recovery boundary
- The complete v4.9.52 workspace is committed under workspace/ in the public GitHub repository.
- Recovery source: complete v4.9.48 workspace archive plus the exact v4.9.52 preview recovered from ChatGPT Library.
- UI source and standalone preview are byte-identical. Searchable make/model/city pickers are attached to seller edit, and year maximum is current year + 1.
- Backend/server remains the verified v4.9.48 baseline; no later backend changes are claimed.

## Verified validation
- GitHub Actions completed successfully.
- npm run validate: 194 tests passed, 0 failed, 0 skipped; UI check and continuity check passed.
- npm run backup and npm run verify-backup passed; ZIP integrity and clean restore passed.
- SHA-256: 117d2a5a0fa765653dabcc21e4aff96cca2a299ae9ad2630fcad9da96dc693f1.

## Latest GitHub backup
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-7-5cf89db
- ZIP: https://github.com/Almogharari/automarket/releases/download/backup-7-5cf89db/AutoMarket_v4_9_52_workspace.zip
- Checksum: https://github.com/Almogharari/automarket/releases/download/backup-7-5cf89db/AutoMarket_v4_9_52_workspace.zip.sha256
- Workflow run: https://github.com/Almogharari/automarket/actions/runs/49590442402.

## Ongoing process
- GitHub main/workspace is the canonical editable source. Every push to main validates workspace/, persists the validated source, creates a new ZIP and SHA-256, and publishes a permanent GitHub Release.
- Future code changes belong under workspace/ and are committed directly to GitHub. The user does not need to upload each version manually.
- A 90-day Actions artifact is a secondary copy; GitHub Release assets are the durable backup.
