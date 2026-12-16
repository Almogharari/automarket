# AutoMarket

Professional Israeli vehicle classifieds marketplace.

## Current source
The workspace/ directory is the canonical editable source. GitHub Actions validates it, persists the validated source, creates a SHA-256-verified ZIP, and publishes it on every push to main.

## Automatic backups
Every push to main runs GitHub Actions: it validates the workspace, creates a full workspace ZIP and SHA-256 checksum, and publishes both as permanent GitHub Release assets. A 90-day Actions artifact is also retained. No repeated manual ZIP upload is required.

## Product direction
Hebrew-first RTL marketplace for Israeli vehicles, not a CRM. Keep seller tools simple; distinguish seller claims from independently verified facts; asking prices are not transaction prices. Future iOS and Android apps should reuse the same backend/API where practical.

See PROJECT_CHECKPOINT.md, RECOVERY_STATUS.md, and CONTINUITY_PROTOCOL.md.


Canonical source: `workspace/` on the `main` branch. Every push is validated and backed up automatically by GitHub Actions.

Last source checkpoint: 2026-12-16.
