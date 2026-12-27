## Verified baseline — 2026-12-27 — v4.9.72
- Repository: https://github.com/Almogharari/automarket
- Branch: main; canonical source: workspace/
- Latest validated source commit: `b2bb68df96134254ae4dc5072e0834cde67107d2`.
- GitHub Actions backup #381: **257 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning because no local `.env` file is present; continuity check passed with 18 handoff artifacts; production container startup/health, persistent SQLite/uploads, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #135: **PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px narrow viewport, desktop layout and no uncaught page errors.
- Permanent backup: [backup-381-b2bb68d](https://github.com/Almogharari/automarket/releases/tag/backup-381-b2bb68d); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,896,693 bytes).
- ZIP SHA-256: `949e9ca0f969173f05d320b4aedb5ab0492999cba9edd6bf0c41c8a8ddd0f4ab`.

## Latest completed batch
- Seller receives an in-app notification when a listing is approved and published.
- Review notification actions open the correct next step: edit and resubmit, create a corrected new listing, or view the published listing. Actions mark the notice as read and refresh the unread count.
- Notification preferences are respected. No CRM functionality, paid services or public deployment added.

## Current development batch — v4.9.72 — 2026-12-27
- Added seller notification on listing approval/publication.
- Review notifications now link to the correct next action: edit/resubmit for corrections, create a corrected new listing after rejection, or view the published listing.
- Actions mark the notification read and refresh unread count.
- Regression coverage added. Validation/backup pending GitHub Actions; v4.9.71 / backup #376 is still the last verified baseline until the new workflows pass.

## Verified baseline — 2026-12-27 — v4.9.71
- Repository: https://github.com/Almogharari/automarket
- Branch: main; canonical source: workspace/
- Latest validated application commit: `30980f7f5e2f801ce5399c1e870ef1149d46d558`.
- GitHub Actions backup #376: **256 tests passed, 0 failed, 0 skipped**; doctor 5 passed with one expected missing-local-.env warning; production container health, persistent SQLite/uploads, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #130: **PASS** — iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught JavaScript errors.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-376-30980f7
- ZIP SHA-256: `5703b66ea3cfbe62ae233c57a95f04e5d6b7e8dfa52d772dfec9108ae7c0d7ec`.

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
