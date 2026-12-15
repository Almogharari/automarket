# AutoMarket

Professional Israeli vehicle classifieds marketplace.

## Current source
The complete current v4.9.52 workspace is stored in the workspace/ directory (51 project files). The original v4.9.48 workspace ZIP is retained as the recovery baseline, and AutoMarket_v4_9_52_preview.html preserves the recovered latest UI artifact.

## Automatic backups
Every push to main runs GitHub Actions: it validates the workspace, creates a full workspace ZIP and SHA-256 checksum, and publishes both as permanent GitHub Release assets. A 90-day Actions artifact is also retained. No repeated manual ZIP upload is required.

## Product direction
Hebrew-first RTL marketplace for Israeli vehicles, not a CRM. Keep seller tools simple; distinguish seller claims from independently verified facts; asking prices are not transaction prices. Future iOS and Android apps should reuse the same backend/API where practical.

See PROJECT_CHECKPOINT.md, RECOVERY_STATUS.md, and CONTINUITY_PROTOCOL.md.
