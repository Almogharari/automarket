# AutoMarket

Professional Israeli vehicle classifieds marketplace.

The repository contains the verified v4.9.48 workspace archive and the recovered v4.9.52 UI preview. GitHub Actions reconstructs the complete workspace, runs npm run validate, creates a SHA-256-verified ZIP, and publishes it on every push to main.

Product direction: Hebrew-first RTL marketplace, not a CRM. Keep seller tools simple; distinguish seller claims from independently verified facts; asking prices are not transaction prices. Future iOS and Android apps should reuse the same backend/API where practical.

See PROJECT_CHECKPOINT.md, RECOVERY_STATUS.md, and CONTINUITY_PROTOCOL.md.
