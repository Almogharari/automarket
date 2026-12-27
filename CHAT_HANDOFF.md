## Verified baseline — 2026-12-27 — v4.9.71
- Repository: https://github.com/Almogharari/automarket
- Branch: main; canonical source: workspace/
- Latest validated application commit: `64983aade73585fa5f3e72d3ce3b9e6d17918520`.
- GitHub Actions backup #375: **256 tests passed, 0 failed, 0 skipped**; doctor 5 passed with one expected missing-local-.env warning; production container health, persistent SQLite/uploads, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #130: **PASS** — iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught JavaScript errors.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-375-64983aa
- ZIP SHA-256: `02152772238cc8f7847bfaec2bf853d1f3c5f7aaa6110ef356e4a77fbd9dbf50`.

## Latest completed batch
- Seller inventory now gives status-specific next steps for published, pending review, needs changes, rejected, paused and sold listings.
- Correction-required listings include a direct edit-and-resubmit action; rejected listings explain how to create a corrected new listing; pending review says to wait without taking action.
- Backup workflow health validation now derives expected app version from package.json.

## Current development batch — 2026-12-27 — v4.9.71
- Seller inventory cards now show clear next steps for published, pending-review, needs-changes, rejected, paused and sold statuses.
- `needs_changes` includes a direct edit-and-resubmit action; `rejected` points to creating a new corrected listing; pending review explains that the seller should wait.
- Regression validation/backup for this batch pending. Do not claim completion until all GitHub Actions jobs and release assets are verified.

# AutoMarket — new chat handoff

Continue the existing project from GitHub. Do not restart, rebuild completed features, or rely on chat history.

## Verified baseline — 2026-12-27
- Repository: https://github.com/Almogharari/automarket
- Branch: main; canonical source: workspace/
- Application version: v4.9.70
- Latest validated application commit: 59c917868fdf53a9cc906405cf6282d4d35b7aa0
- Backup workflow #370: SUCCESS — 252 passed, 0 failed, 0 skipped.
- WebKit workflow #125: SUCCESS — iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop and no uncaught errors.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-370-59c9178
- ZIP: AutoMarket_v4_9_70_workspace.zip; 4,462,806 bytes.
- ZIP SHA-256: ed8eaa1d8fd2fc61357d0a05cbb657f5f2bf7adb1dbddaf3ae619a7faf02a337

## Latest completed batch
- Seller bulk controls now enable only actions compatible with every selected listing status: price/pause for published, resume for paused, and sold for published/paused.
- Select-visible reflects all/partial/none; search and filters clear stale selection and recalculate control availability.
- Regression tests added. Preview and served HTML remain byte-identical.
- Production container, health, persistent storage, clean restore, ZIP integrity and SHA-256 passed.

## Next development focus
Continue seller listing creation and publishing journey: review draft/pending/rejected/needs-changes states, make the next required action clear, and test the complete seller journey. Do not turn AutoMarket into a CRM.

## Constraints
- Hebrew RTL, mobile-first, polished Israeli vehicle marketplace.
- Package quotas: private 5 listings/1 user; basic 15/2; advanced 30/5; premium 50/10.
- No local npm; validate with GitHub Actions Node.js 22+.
- No paid accounts, hosting, storage or public deployment without explicit approval.
- Never claim checks passed until every required job and step is complete.
- Do not ask the user to upload backups; use GitHub directly.

## Launch blockers
Physical iPhone/Safari acceptance; hosting/domain/storage/secrets; encrypted off-site live-data backup and real restore; payment/email/SMS integrations.
