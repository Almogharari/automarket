## 2027-01-02 — chunked photo-upload streaming limit

- Added a regression for uploads sent with chunked transfer encoding and no `Content-Length` header.
- Confirms oversized streams receive HTTP 413 and leave no partial image record or file.
- Verified: 290 tests passed, 0 failed, 0 skipped; WebKit mobile/desktop checks passed; production container health and persistent storage passed; ZIP integrity, SHA-256 and clean restore passed.
- Permanent workspace backup: [backup-568-2bfb142](https://github.com/Almogharari/automarket/releases/tag/backup-568-2bfb142).
- App version remains v4.9.73.

## 2026-12-30 — buyer favorites removal browser acceptance

- Added a buyer UI regression covering favorite removal, disappearance from the favorites panel, account API state and persistence after page reload.
- Verified full WebKit buyer/seller journey and listing lifecycle notifications; 286 tests passed, 0 failed, 0 skipped.
- Permanent workspace backup [backup-535-2c75764](https://github.com/Almogharari/automarket/releases/tag/backup-535-2c75764).
- App version remains v4.9.73.

## 2026-12-30 — inspection-center buyer browser acceptance

- Added a mobile WebKit buyer journey covering listing detail, inspection-center search, rendered results, distance, map navigation and OpenStreetMap attribution.
- Scoped buyer inquiry browser controls to the primary listing region after opening listing detail.
- Verified: 286 tests passed, 0 failed, 0 skipped; full mobile/desktop WebKit run passed; production container health and persistent storage passed; ZIP integrity, SHA-256 and clean restore passed.
- Published permanent workspace backup [backup-532-efcd50e](https://github.com/Almogharari/automarket/releases/tag/backup-532-efcd50e).
- App version remains v4.9.73.

## 2026-12-30 — inspection-center radius and coordinate filtering

- Filtered invalid latitude/longitude values and any inspection-center result beyond the requested radius, independently of upstream provider behavior.
- Added regression coverage for invalid coordinates and out-of-radius provider results.
- Verified with GitHub Actions: 286 tests passed, 0 failed, 0 skipped; WebKit mobile/desktop emulation passed; production container health and persistent storage passed; archive integrity, SHA-256 and clean restore passed.
- Published permanent workspace backup [backup-528-e2c8de2](https://github.com/Almogharari/automarket/releases/tag/backup-528-e2c8de2).
- App version remains v4.9.73.

## 2026-12-30 — verified continuity handoff

- Recorded successful GitHub Actions validation for documentation commit `1eb5ea4f8000b5db134e34a0d97d248b6a750249`: 283 tests passed, 0 failed, 0 skipped; WebKit mobile/desktop emulation passed; production container health and persistent storage passed; archive integrity, SHA-256 and clean restore passed.
- Published permanent workspace backup [backup-521-1eb5ea4](https://github.com/Almogharari/automarket/releases/tag/backup-521-1eb5ea4).
- No application behavior or version change; app remains v4.9.73.

## 2026-12-30 — seller photo management UI acceptance verified

- Completed and verified the seller's managed-photo journey through the visible inventory controls: upload two distinct images, refresh and render both images, reorder the cover image, remove one selected image, and confirm the listing remains private while each photo change awaits moderation.
- The browser fixture now uses two distinct PNG byte sequences because the server correctly rejects duplicate image content; this was a test-fixture correction, not a relaxation of the upload rules.
- GitHub Actions backup run **52745284694**: **282 tests passed, 0 failed, 0 skipped**; doctor 5 passed / 1 expected warning because CI has no local `.env`; UI structural checks and continuity checks passed; ZIP SHA-256, archive integrity and clean restore passed; production container startup, health and persistent storage passed.
- Mobile WebKit run **52745284801: PASS** — seller photo upload, reorder and removal UI journey, plus existing mobile/desktop checks, iPhone 13 emulation, Hebrew RTL, 320px viewport and no uncaught page errors. This is browser emulation, not physical iPhone/Safari testing.
- Latest verified code commit: `4f84d357c9a61eb61144c86c9233ded0fbeae70c`.
- Permanent backup: [backup-517-4f84d35](https://github.com/Almogharari/automarket/releases/tag/backup-517-4f84d35); ZIP `AutoMarket_v4_9_73_workspace.zip`, 5,244,737 bytes; SHA-256 `98faf3d29b723b0b98b63315204d5388d7af439603a1e60e16697b5cdc490aca`.
- Application version remains v4.9.73. No paid services or public deployment were activated. Continue consolidated prelaunch acceptance, prioritizing remaining buyer/seller journeys and security boundaries. Physical iPhone/Safari, hosting/domain, production secrets, remote customer-data backups and external payment/email/SMS providers remain outstanding; do not activate paid services or deployment without approval.

## 2026-12-30 — verified seller status lifecycle and team permission boundaries

- Fixed business invitation URL handling: search URL synchronization now preserves a valid `team_invite` token, allowing a new invited user to complete registration and join the business account.
- Added browser acceptance for the sales team role: inventory reads, CSV export, team inventory actions, listing edit/delete, bulk price/status changes and individual status changes all return 403; the owner's published listing remains unchanged.
- Added the complete seller listing-status browser journey: pause removes a listing from public view and notifies its favoriting buyer; resume requires moderation; sold removes it from public view and notifies the buyer; reopening also requires moderator approval before public visibility returns.
- GitHub Actions backup #503 verified the invitation-link fix; backup #504 verified sales-role restrictions; backup #505 verified the full listing-status lifecycle. Latest backup: **282 tests passed, 0 failed, 0 skipped**; doctor 5 passed / 1 expected missing-local-`.env` warning; UI and continuity checks passed; production container startup, health and persistent storage passed.
- Mobile WebKit workflow #257: **PASS** — seller registration and team invitation, sales-role permission checks, listing pause/resume/sold/reopen, moderation, buyer notifications, iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari testing.
- Latest verified code commit: `9c0c2f038ce3b2e3bedd09dde5730d81fa0fa0e0`.
- Permanent backup: [backup-505-9c0c2f0](https://github.com/Almogharari/automarket/releases/tag/backup-505-9c0c2f0); ZIP `AutoMarket_v4_9_73_workspace.zip`, 5,238,658 bytes; SHA-256 `16d0239278abf28db7d6c4ab0bc2ad92f33a2982d120e53373e10a677ff6f0aa`.
- Application version remains v4.9.73. No paid services or public deployment were activated. Continue consolidated prelaunch acceptance; physical iPhone/Safari, hosting/domain, production secrets, remote customer-data backups and external payment/email/SMS providers remain outstanding and require separate approval where applicable.

## 2026-12-28 — buyer inquiry publication-state acceptance
- Added end-to-end coverage for inquiry eligibility across pending-review, needs-changes, paused, sold, deleted and published listing states; rejected inquiries are not stored.
- Validation: 275 tests passed, 0 failed, 0 skipped; Mobile WebKit #202 passed; production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup: [backup-449-3d5a714](https://github.com/Almogharari/automarket/releases/tag/backup-449-3d5a714).

## 2026-12-28 — public listing detail acceptance
- Added end-to-end HTTP coverage for the listing detail publication boundary, seller-declaration transparency, contact-data privacy, owner state, and paused/deleted listing visibility.
- Validation: 274 tests passed, 0 failed, 0 skipped; Mobile WebKit #200 passed; production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup: [backup-447-2c545d8](https://github.com/Almogharari/automarket/releases/tag/backup-447-2c545d8).

## 2026-12-28 — concurrent seller listing quota acceptance (verified)
- Added an HTTP integration regression that starts two listing submissions simultaneously when a private seller has one remaining slot. Exactly one request succeeds, the other receives `listing_quota_reached`, and the account never exceeds its five-listing allowance.
- GitHub Actions backup #446: **273 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning because CI has no local `.env`; ZIP integrity, SHA-256, clean restore and production container startup/health with persistent storage passed.
- Mobile WebKit #199: **PASS** — iPhone 13 emulation, Hebrew RTL, search, 320px viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari acceptance.
- Permanent backup: `backup-446-36f3d3c`; ZIP SHA-256 `b2ef71a3c2e833c9333a2e1acbeb44e09440b6baca6e94719bf22efc452d6344`.
- Code commit: `36f3d3cda4fb4991395f8fffbffa6a71bc18c4ce`. No user-facing feature changes. Continue consolidated prelaunch acceptance; no paid services or public deployment.

## 2026-12-28 — buyer inquiry rate-limit isolation (verified)
- Added an HTTP integration regression covering the per-account inquiry submission limit: the first 15 distinct listing inquiries are accepted, the 16th is rate-limited without persistence, and a separate buyer can still submit independently.
- GitHub Actions backup #445: **272 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning because CI has no local `.env`; ZIP integrity, SHA-256, clean restore and production container startup/health with persistent storage passed.
- Mobile WebKit #198: **PASS** — iPhone 13 emulation, Hebrew RTL, search, 320px viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari acceptance.
- Permanent backup: `backup-445-af095de`; ZIP SHA-256 `75f314c6472eeed365ffb93b76b433a252ce1fe079c148a77436d4c94cfbfb43`.
- Code commit: `af095de68792ad19c988a94c895dbb7adb987926`. No user-facing feature changes. Continue consolidated prelaunch acceptance; no paid services or public deployment.

## 2026-12-28 — expired-session and single-device logout acceptance (verified)
- Added HTTP integration coverage proving expired sessions are rejected and deleted when presented, while logout revokes only the presented session and preserves other active sessions on the same account.
- GitHub Actions backup #443: **271 tests passed, 0 failed, 0 skipped**; production container startup/health, persistent database/uploads, ZIP integrity, SHA-256 and clean restore passed. Doctor reports 5 passed, 0 failed, 1 expected warning because CI has no local `.env`.
- Mobile WebKit #197: **PASS** — iPhone 13 emulation, Hebrew RTL, search, 320px viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari acceptance.
- Permanent backup: `backup-443-3f0d158`; ZIP SHA-256 `2dfd3e4f5260e8059abbf810d10e70e72e471264b4a67fd1e29abe3e71da991a`.
- Next: continue consolidated prelaunch acceptance of buyer/seller journeys and account boundaries. No paid services or public deployment.

## 2026-12-28 — authentication session and login-throttling acceptance (verified)
- Added an isolated HTTP integration test for account registration and login: session cookies are HttpOnly, SameSite=Strict, path-scoped and seven-day; raw session tokens are not stored in SQLite; each successful login creates a fresh session.
- Verified normalized email login, generic invalid-credential responses, no session creation on failed attempts, and HTTP 429 throttling after ten login attempts without changing existing sessions.
- GitHub Actions backup #442: **270 tests passed, 0 failed, 0 skipped**; production container startup/health, persistent database/uploads, ZIP integrity, SHA-256 and clean restore passed. Doctor reports 5 passed, 0 failed, 1 expected warning because CI has no local `.env`.
- Mobile WebKit #196: **PASS** — iPhone 13 emulation, Hebrew RTL, search, 320px viewport, desktop layout and no uncaught page errors. This is emulation, not physical iPhone/Safari acceptance.
- Permanent backup: `backup-442-5ccd684`; ZIP SHA-256 `8f21230f8292b54f0f0a3e7499120c30b15288451de30202aea41f7b92b2fee8`.
- Next: continue consolidated prelaunch acceptance, focusing on remaining account-security and end-to-end buyer/seller journeys. No paid services or public deployment.

## 2026-12-28 — business-team access revocation and inquiry isolation (verified)
- Regression confirms a removed team member loses business inventory, private photo and seller-inquiry access; listing edits, status changes, deletion, photo upload/reorder/delete and inquiry updates are denied. Business listing/photo/inquiry data remain unchanged.
- Removing a member clears their inquiry assignment and records the assignment release in the business inquiry history. The member's independent account and session remain active, and the business seat is released.
- GitHub Actions backup #441: **269 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning (CI has no local `.env`); UI/source checks, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #195: **PASS** — iPhone 13 emulation, Hebrew RTL, search, 320px viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari acceptance.
- Permanent backup: `backup-441-ca5810a`; ZIP SHA-256 `9a102e479803e1ed175fbbe4d4590b45e114ec090f5e163423b3078845e0dd89`.

## v4.9.73 — session revocation account boundary (2026-12-28)
- Added regression coverage proving logout-all invalidates all sessions for the current account and leaves other accounts signed in.
- Validation: 268 tests passed, 0 failed, 0 skipped; Mobile WebKit #187 passed; backup #433 and clean restore verified.
- Permanent backup: [backup-433-f40960e](https://github.com/Almogharari/automarket/releases/tag/backup-433-f40960e).

## v4.9.73 — buyer private-data isolation acceptance (2026-12-28)
- Added end-to-end account-isolation coverage for saved searches, favorites/private buyer tracking and notifications.
- Cross-account reads and mutations are denied or leave the owner's private data unchanged.
- Validation: 268 tests passed, 0 failed, 0 skipped; Mobile WebKit #186 passed; backup #432 and clean restore verified.
- Permanent backup: [backup-432-d8e934d](https://github.com/Almogharari/automarket/releases/tag/backup-432-d8e934d).

## v4.9.73 — concurrent business invitation race protection (2026-12-27)
- Duplicate pending invitations are rechecked inside the serialized write transaction; concurrent duplicate requests can no longer create multiple pending invites or reserve extra seats.
- Added an HTTP concurrency regression confirming one invite is created and one seat is reserved.
- Validation: 267 tests passed, 0 failed, 0 skipped; Mobile WebKit #185 passed; backup #431 and clean restore verified.
- Permanent backup: [backup-431-db5e3ba](https://github.com/Almogharari/automarket/releases/tag/backup-431-db5e3ba).

## v4.9.72 — admin browser lifecycle acceptance (2026-12-27)
- WebKit now exercises real report creation by a signed-in buyer and resolution through the admin UI, including confirmation feedback and queue refresh.
- WebKit now exercises a seller Premium package request and admin approval through the UI, verifying the resulting 50-listing / 10-user quota.
- Validation: 266 tests passed, 0 failed, 0 skipped; Mobile WebKit #179 passed; backup #425 and clean restore verified.
- Permanent backup: [backup-425-b8031a2](https://github.com/Almogharari/automarket/releases/tag/backup-425-b8031a2).

## v4.9.72 — admin report lifecycle (2026-12-27)
- Added tests for resolving/dismissing reports, invalid decisions, duplicate review protection and pending queue removal.
- Admin report actions now show success/error feedback and refresh the queue after success.
- Validation: 266 tests passed, 0 failed, 0 skipped; Mobile WebKit #177 passed; backup #423 and clean restore verified.
- Permanent backup: [backup-423-84aef8a](https://github.com/Almogharari/automarket/releases/tag/backup-423-84aef8a).

## v4.9.72 — admin moderation browser acceptance (2026-12-27)
- WebKit now exercises the real admin panel: invalid-key feedback, pending listing approval, pending queue refresh, reports queue and business-plan queue.
- Validation: 265 tests passed, 0 failed, 0 skipped; Mobile WebKit #173 passed; backup #419 and clean restore verified.
- Permanent backup: [backup-419-f62c697](https://github.com/Almogharari/automarket/releases/tag/backup-419-f62c697).

## v4.9.72 — package downgrade acceptance verified (2026-12-27)
- Added regression coverage for package downgrades with existing listings, active team members and pending invitations.
- Existing published listings remain searchable; over-quota sellers cannot publish more listings. Existing team members/invitations are preserved; new invitations are blocked until seat usage returns within quota.
- Mobile WebKit #171 passed; backup #417 verified 265 tests, production container health, persistent storage and clean restore.
- Permanent backup: [backup-417-a64fc7a](https://github.com/Almogharari/automarket/releases/tag/backup-417-a64fc7a).

## 2026-12-27 — Admin package-request review coverage (v4.9.72)
- Added admin integration coverage for approval/rejection lifecycle, quota application, request notes, invalid and duplicate decisions, and pending queue filtering.
- Existing admin credential and team-member promotion protections remain covered.
- Validation: 264 tests passed, 0 failed, 0 skipped; Mobile WebKit #169 passed; permanent backup #415 published and clean restore verified.

## 2026-12-27 — Business seat lifecycle and package quota coverage (v4.9.72)
- Verified business package seats end-to-end: pending invitations reserve capacity, acceptance converts the reservation into an active member, and member removal frees the seat.
- Added regression coverage for package overflow, accepted-invite revocation protection and replacement invitations after removal.
- Verified all seller listing caps: 5 / 15 / 30 / 50; verified seat caps: 1 / 2 / 5 / 10 (owner included).
- Validation: 263 tests passed, 0 failed, 0 skipped; Mobile WebKit #166 passed; permanent backup #411 published and clean restore verified.

## 2026-12-27 — Seller team access boundaries (v4.9.72)
- Added regression coverage for roster visibility, invitation privacy, cross-tenant invite/member operations and membership removal permissions.
- Validation: 261 tests passed; Mobile WebKit #160 passed; permanent backup #405 published.

## 2026-12-27 — Privacy regression coverage (v4.9.72)
- Added buyer sent-inquiry ownership, seller cross-tenant mutation denial, and notification account-isolation integration tests.
- Validation: 260 tests passed; Mobile WebKit #159 passed; permanent backup #404 published.

## v4.9.72 — seller inquiry notification routing (2026-12-27)
- Added exact inquiry references to seller inquiry notifications and a direct “מעבר לפנייה” action.
- Opening the action marks the notification read and focuses the matching seller inbox card.
- Added a backward-compatible SQLite migration and extended mobile browser E2E coverage.
- Mobile WebKit #158 passed; backup #403 verified 259 tests, production smoke and clean restore.

## Verified continuity handoff — 2026-12-27 — v4.9.72 simple seller inquiry follow-up
- Latest main commit: `bb9057c0a3c9c09d30ca730a8ba1321855479014`; application version remains v4.9.72.
- Seller inbox now supports a deliberately simple workflow: direct phone/WhatsApp contact, status update (new/contacted/closed), and an optional follow-up date. It does not add CRM-style private-note editors, contact logs, activity timelines, lead assignments or buyer-update editors.
- Mobile WebKit #151: **PASS** — complete seller registration/listing/photo retry/moderation journey, buyer registration/search/contact, short-message validation, buyer sent history, seller inbox, seller status update, follow-up date, and inquiry closure. Hebrew RTL, iPhone 13 emulation, 320px mobile and desktop checks passed. Emulation is not physical iPhone acceptance.
- GitHub Actions backup #396: **259 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning (CI has no local `.env`); UI/source checks, continuity with 18 handoff artifacts, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore all passed.
- Permanent backup: [backup-396-bb9057c](https://github.com/Almogharari/automarket/releases/tag/backup-396-bb9057c); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,921,183 bytes), SHA-256 `445fdfc892cf817f1f5c01fc695285cfabb5a7d1e8aa5814e97fed902af99ff9`.
- No paid services or public deployment. Physical iPhone/Safari acceptance remains outstanding.

## v4.9.72 — simple seller inquiry follow-up (2026-12-27)
- Added seller-facing status selection and optional follow-up date to the existing inquiry inbox, retaining direct phone and WhatsApp contact.
- Added browser E2E for seller update, buyer-visible status, follow-up date and closure.
- Kept the workflow intentionally simple; no CRM-style notes, activity logs or assignment/task expansion.
- Mobile WebKit #151 passed; backup #396 verified 259 tests and clean restore.

## Verified continuity handoff — 2026-12-27 — v4.9.72 buyer-to-seller contact journey
- Latest code commit: `6ef83422ea53b46965355972a39533679fa543f7`.
- GitHub Actions backup #391: **259 tests passed, 0 failed, 0 skipped**; doctor reported 5 passed, 0 failed and 1 expected warning because CI has no local `.env`; UI/source and continuity checks passed with 18 handoff artifacts; production container health and persistent storage passed; ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #146: **PASS** — browser journey registers a seller, submits a listing and retries a simulated photo-upload failure; admin approval makes it searchable; a separate buyer registers, searches, opens the listing contact form, sees short-message validation, submits an inquiry, and verifies buyer sent-history, seller inbox and seller notification. Existing accessibility, Hebrew RTL, 320px mobile and desktop checks passed. iPhone 13 is emulated, not a physical-device test.
- Permanent backup: [backup-391-6ef8342](https://github.com/Almogharari/automarket/releases/tag/backup-391-6ef8342); workspace ZIP `AutoMarket_v4_9_72_workspace.zip` (4,916,059 bytes) and SHA-256 sidecar.
- App version remains v4.9.72. No paid services or public deployment.

## v4.9.72 — buyer-to-seller inquiry browser journey (2026-12-27)
- Added browser-level coverage across seller publication and moderation, buyer search and contact, short-message validation, inquiry submission, buyer history, seller inbox and seller notification.
- GitHub Actions backup #391: 259 tests passed, 0 failed, 0 skipped; WebKit #146 passed. Permanent ZIP/SHA-256 release and clean restore verified.

## Verified continuity handoff — 2026-12-27 — v4.9.72 seller browser publication journey
- Latest verified source commit: `0a10ed226e20cc8b2cb237b87969ef484acde11c`.
- GitHub Actions backup #388: **259 tests passed, 0 failed, 0 skipped**; continuity check passed with 18 handoff artifacts; production container health and persistent storage passed; ZIP integrity, SHA-256 verification and clean restore passed. All backup workflow steps succeeded on retry after a transient GitHub API timeout.
- Mobile WebKit #143: **PASS** — browser-level seller journey exercises registration, required-field blocking, all three publishing steps, live listing preview, preselected photo, quality-review confirmation, submission to pending review, simulated photo-upload failure and successful retry. Existing mobile/desktop and accessibility checks also passed. iPhone 13 is emulated, not a physical-device test.
- Permanent backup: [backup-388-0a10ed2](https://github.com/Almogharari/automarket/releases/tag/backup-388-0a10ed2); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,910,564 bytes) and SHA-256 sidecar.
- Application version remains v4.9.72. No paid services or public deployment.

## v4.9.72 — seller publishing browser journey verified (2026-12-27)
- Expanded the WebKit browser checks into an actual seller UI journey: registration, required-field validation, wizard progression, photo selection and preview, live listing preview, quality confirmation, listing submission, transient upload failure and retry.
- GitHub Actions backup #388: 259 tests passed, 0 failed; Mobile WebKit #143 passed. Existing server integration coverage verifies photo storage and moderation privacy.
- Permanent backup: [backup-388-0a10ed2](https://github.com/Almogharari/automarket/releases/tag/backup-388-0a10ed2).
- ZIP SHA-256: `84afa09d601a3a684c44aa20f5f6c9b209d32c1cbffbc9ba48729a50fd130b5f`.
- App version remains v4.9.72. No paid services or public deployment.

## v4.9.72 — seller listing and photo publication journey verified (2026-12-27)
- Added end-to-end integration coverage for the full initial publishing path: create a listing, upload a photo, verify the listing and photo remain private while pending review, approve as admin, verify public search and photo access, and verify seller notification and inventory state.
- GitHub Actions backup #384: 259 tests passed, 0 failed; Mobile WebKit #139 passed.
- Permanent backup: [backup-384-a6df253](https://github.com/Almogharari/automarket/releases/tag/backup-384-a6df253).
- ZIP SHA-256: `782a34f1fc04c3f8b2e38e5251e7ee369b9ab685aab1748d15117fc1fbb3b536`.
- Application version remains v4.9.72; no paid services or public deployment.

## v4.9.72 — complete seller correction and rejection recovery (2026-12-27)
- Added an end-to-end server integration regression test for the full seller review recovery journey: request changes, receive and read the notification, correct and resubmit, receive rejection, prevent editing the rejected listing, and create a distinct replacement listing that enters review.
- GitHub Actions backup #382 and Mobile WebKit #137 both passed. Permanent ZIP/SHA-256 backup: [backup-382-28400df](https://github.com/Almogharari/automarket/releases/tag/backup-382-28400df).
- ZIP SHA-256: `0b91de5b256530596d2c0ede1e011851db89a58fde97faeb0d68deb6e3ef97b3`.
- Application version remains v4.9.72; no paid infrastructure or public deployment.

## v4.9.72 — seller review notifications become actionable (2026-12-27)
- Sellers now receive an in-app notification when a listing is approved and published.
- Review notifications show a direct next action: edit and resubmit for corrections, create a corrected new listing after rejection, or jump to the listing after approval.
- Opening an action marks that notification as read, navigates to the seller inventory, and opens the edit form or publication area as appropriate.
- Added regression coverage for approval notification persistence and status-aware notification actions. Existing notification preferences are respected.
- No payment, email/SMS provider, paid service, or public deployment added.
- GitHub Actions backup #381: **257 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning because no local `.env` file is present; continuity check passed with 18 handoff artifacts; production container startup/health, persistent SQLite/uploads, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #135: **PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px narrow viewport, desktop layout and no uncaught page errors.
- Permanent backup: [backup-381-b2bb68d](https://github.com/Almogharari/automarket/releases/tag/backup-381-b2bb68d); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,896,693 bytes).
- ZIP SHA-256: `949e9ca0f969173f05d320b4aedb5ab0492999cba9edd6bf0c41c8a8ddd0f4ab`.

## v4.9.71 — seller publishing status guidance (2026-12-27)
- Added clear next steps to seller inventory cards for pending review, corrections required, rejected, paused, sold and published listings.
- Correction-required listings now show a direct edit-and-resubmit action; rejected listings explain that a new corrected listing is needed; pending listings explicitly say no action is required while review is underway.
- Added responsive status guidance and regression coverage. No backend transitions, package limits, paid services or deployment settings changed.
- GitHub Actions backup #376: **256 tests passed, 0 failed, 0 skipped**; doctor 5 passed with one expected missing-local-.env warning; production container startup/health, persistent SQLite/uploads, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #130: **PASS** — iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught JavaScript errors.
- Permanent backup: [backup-376-30980f7](https://github.com/Almogharari/automarket/releases/tag/backup-376-30980f7); ZIP `AutoMarket_v4_9_71_workspace.zip` (4,680,318 bytes), SHA-256 `5703b66ea3cfbe62ae233c57a95f04e5d6b7e8dfa52d772dfec9108ae7c0d7ec`.

## v4.9.70 — seller bulk action status safety (2026-12-27)
- Bulk price updates and pausing are enabled only when all selected ads are published; resubmission requires all selected ads to be paused; marking sold accepts only published/paused ads.
- Select-visible now reports checked, indeterminate and empty states. Filtering/searching clears selection and recalculates bulk action eligibility.
- Added regression coverage. GitHub Actions backup #370: 252 tests passed, 0 failed, 0 skipped; production container, persistent storage, clean restore, ZIP/SHA and source/preview identity passed.
- WebKit #125: PASS. Release: https://github.com/Almogharari/automarket/releases/tag/backup-370-59c9178.
- ZIP SHA-256: `ed8eaa1d8fd2fc61357d0a05cbb657f5f2bf7adb1dbddaf3ae619a7faf02a337`.
- No version bump, paid services or public deployment.

- Seller bulk management now enables only actions compatible with every selected listing status: price updates and pausing for published ads, resubmission for paused ads, and sold marking for published/paused ads. The visible-selection checkbox now reflects checked/partial/empty states, and a regression test covers the eligibility rules.

## v4.9.70 — seller inventory selection feedback (2026-12-27)
- Search, status and age filters now clear stale bulk-selection feedback and reset the visible-selection checkbox when the displayed inventory changes.
- Added regression coverage for all three filter controls. Validation pending GitHub Actions.

## v4.9.70 — buyer saved-vehicles empty-state recovery (2026-12-26)
- A truly empty saved-vehicles list now directs the buyer back to vehicle search.
- A search/filter combination with no matches now offers a one-tap reset of both controls and restores focus to the search input.
- Added regression coverage; standalone preview remains byte-identical to the served UI.
- GitHub Actions #364: 249 tests passed, 0 failed, 0 skipped; production container smoke test, workspace reconstruction, clean restore and permanent backup passed.
- Mobile WebKit #119: PASS.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-364-853638a; ZIP SHA-256: `2cab09cc54e0413685883cc24646a53b197baf64da2a81fb63e2eb88ab70b544`.
- No version bump, paid service or public deployment.

## v4.9.70 — buyer search URL restoration fix and browser acceptance (2026-12-26)
- Fixed initialization order so shareable search filters are restored before the first listing request; the first fetch can no longer overwrite the requested filter state.
- Kept `public/index.html` and `AutoMarket_v4_9_70_preview.html` byte-identical.
- Expanded mobile WebKit acceptance to cover hero search URL synchronization, invalid price-range rejection, budget quick-filter toggle, SUV category shortcut and filter restoration after reload.
- WebKit #114: PASS. GitHub Actions backup #359: 248 tests passed, 0 failed, 0 skipped; production container smoke test, workspace reconstruction, clean restore and permanent release passed.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-359-338832c; ZIP SHA-256: `28cb89c70df6d27f6cf5da83f24829351ac08c0a838bd2701cc3ee17902957f9`.
- No package version change and no paid services provisioned.

## 2026-12-26 — extended WebKit accessibility checks
- WebKit now checks accessible names on visible links as well as buttons, fields and dialogs.
- Added checks for alt attributes on every image, page title and exactly one main landmark.
- WebKit #110 passed mobile iPhone 13 emulation, 320px viewport, Hebrew RTL, desktop layout, no horizontal overflow and no uncaught JavaScript errors.
- Backup #355: 248 tests passed, 0 failed, 0 skipped; production-container smoke test and permanent ZIP/SHA-256 release passed.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-355-9876beb.
- Application version remains v4.9.70; no paid services provisioned.

## 2026-12-26 — accessible controls and dialogs verified
- Added WebKit accessibility smoke checks for visible buttons, form fields and dialogs.
- Fixed the admin token field accessible name and labelled the seller profile dialog.
- Synchronized the v4.9.70 preview with the live UI source.
- GitHub Actions #352: 248 tests passed, 0 failed, 0 skipped; production container, workspace reconstruction and permanent backup passed.
- Mobile WebKit #108 passed mobile, narrow viewport, desktop, JavaScript-error and accessible-name checks.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-352-fd10e58; ZIP SHA-256: 0ecb147e0a6b69ba8292f37a23f35bb1dd3b3187d72999495cfe1eaf952cc04a.
- Hosting and off-site storage remain unprovisioned by choice; continue development/CI without paid services.

## 2026-12-26 — encrypted off-site backup publishing verified
- S3-compatible object storage publishing integrated into the encrypted live-data backup workflow.
- 248 tests passed, 0 failed, 0 skipped in GitHub Actions #348; mock object-storage upload and failure-preservation tests included.
- Mobile WebKit #104 passed; production container smoke test and permanent backup #348 passed.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-348-ac743ec (workspace ZIP + SHA-256).
- Real provider provisioning, remote lifecycle retention, scheduling and restore test remain pending; app version remains 4.9.70.

## 2026-12-26 — encrypted off-site backup publishing
- Added optional AWS Signature V4 upload of already AES-256-GCM-encrypted live-data snapshots to S3-compatible object storage without adding runtime dependencies.
- Uploads the authenticated manifest last; partial configuration, unsafe paths, symlinks and non-HTTPS remote endpoints fail closed.
- Local encrypted snapshot remains available if remote upload fails; the existing wrapper still restores the application service.
- Added mock object-storage tests; final GitHub Actions validation pending.

## 2026-12-25 — handoff verification refreshed
- Recorded automatic backup #343 as successful with ZIP and SHA-256 sidecar verified.
- Recorded mobile WebKit workflow #99 as successful for mobile and desktop browser checks.
- Application version remains 4.9.70; this is a documentation-only update.

## 2026-12-25 — refreshed durable project handoff
- Synchronized root checkpoint, workspace checkpoint and CHAT_HANDOFF.md with live GitHub state.
- Latest verified automatic backup #337 completed successfully; all seven substantive workflow steps passed.
- Permanent release: https://github.com/Almogharari/automarket/releases/tag/backup-337-438f36d (workspace ZIP + SHA-256 sidecar).
- Documentation-only update; application version remains 4.9.70.

## 2026-12-24 — durable new-chat continuity handoff
- Added a mandatory recovery protocol, concise root checkpoint and CHAT_HANDOFF.md so future chats resume from the verified GitHub workspace rather than chat history.
- GitHub Actions #334: SUCCESS; all seven substantive steps passed, including workspace reconstruction/validation/package, production-container smoke test, workspace persistence, permanent release and secondary artifact upload.
- Verified release: https://github.com/Almogharari/automarket/releases/tag/backup-334-09af6f9 (workspace ZIP + SHA-256 sidecar).
- Application behavior/version unchanged; latest recorded full test suite remains #325: 241 passed, 0 failed, 0 skipped. WebKit #83 passed.

## 2026-12-24 — verified restart-safe live-data backup
- GitHub Actions #325: **241 tests passed, 0 failed, 0 skipped**; five backup-wrapper scenarios, Docker production smoke test, persistent SQLite/upload storage, Bash syntax, ZIP integrity and clean restore passed.
- WebKit workflow #83: PASS.
- Permanent source backup: https://github.com/Almogharari/automarket/releases/tag/backup-325-c900a0b — SHA-256 `fc237f887092f1417050e122c812eff36bc05110d18056d5e3d42dcc7b91bf22`.

## 2026-12-24 — safer encrypted live-data backup orchestration
- Added `scripts/backup-live-data.sh`; validates the backup key and Compose configuration before stopping AutoMarket, preserves an already-stopped service, and uses an EXIT trap to restart a running app after either backup success or failure.
- Added five regression tests for invalid key, successful backup/restart, backup failure/restart, pre-stopped service and restart failure.
- GitHub Actions #320: **241 tests passed, 0 failed, 0 skipped**; Docker production smoke test, persistent data paths, backup ZIP integrity and clean restore passed. Bash syntax validation passed.
- WebKit workflow #78: PASS.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-320-d98cb47 — SHA-256 `61442cb9a9bcc3585d0ab4ef3b1f1940c2ac967c525f93198913046956600f37`.

## 2026-12-24 — Encrypted live-data backup and restore
- Added an encrypted snapshot utility for the live SQLite database and uploaded photos. It requires a stopped service, checkpoints WAL, checks SQLite integrity and refuses symbolic links.
- Each data file is protected with AES-256-GCM; a scrypt-derived key protects a manifest HMAC and per-file SHA-256 digests.
- Added a non-destructive restore utility that requires explicit confirmation, verifies the manifest, decrypts into staging, checks SQLite integrity/foreign keys and refuses to overwrite existing data.
- Added an optional Compose backup profile with a separate local backup volume and 14-snapshot default retention. Off-site replication still requires a hosting/object-storage provider.
- GitHub Actions #310: **236 tests passed, 0 failed, 0 skipped**; Docker Compose config, image build, production container health and persistent storage passed. WebKit workflow #68: PASS.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-310-ae4cca3 — SHA-256 `c50ce0f57b4c5c90299e7ebf56c83a7a9f5027015c503a6d8a61d11eb2f461f2`.

## 2026-12-24 — Production security hardening (v4.9.70)
- Logout and logout-all now clear the session cookie with the Secure attribute in production, matching the login cookie policy.
- Added Strict-Transport-Security (one-year max-age) only for production requests confirmed as HTTPS directly or through an explicitly trusted TLS reverse proxy; plain HTTP does not receive HSTS.
- Added regression tests for baseline browser security headers, trusted-proxy HSTS, production logout cookie attributes and HTTP behavior.
- Bumped application and container release version to 4.9.70.
- Validation: PASS — GitHub Actions #305, **232 tests passed, 0 failed, 0 skipped**; production Docker smoke test, backup ZIP integrity and clean restore passed. WebKit workflow #63 passed.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-305-5b2ec96 — SHA-256 `73287477336cdc588dbda6729983bc28431b58eb22319e9739d6cbcf2f623ec2`.

## 2026-12-24 — Production Docker deployment baseline
- Added a Node.js 22 production Docker image with an unprivileged runtime user, read-only root filesystem, dropped Linux capabilities and startup preflight.
- Added Docker Compose with localhost-only port binding, mandatory external ADMIN_TOKEN and a persistent named volume shared by SQLite and uploaded photos.
- Extended GitHub Actions to validate Compose configuration, build the image, run a production-mode container and verify health plus persistent storage.
- Documented HTTPS reverse-proxy requirements and encrypted, coordinated live-data backup/restore; real hosting and production secrets remain unconfigured until provisioned.
- Validation: PASS — GitHub Actions #300, 229 tests passed / 0 failed / 0 skipped; Docker Compose, production image, container health and persistent storage passed. WebKit workflow #58 passed.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-300-a2cdf1a — SHA-256 `ac70541dc1e2fc91809b28f1c36a0723212fb07ca210b11cf6cd66b69ede2448`.

- 2026-12-23 — Favorite API listing ID validation
- Favorite creation rejects missing, null, non-string, blank and oversized listing IDs with HTTP 400 before querying SQLite.
- Added HTTP regression coverage for eight malformed input shapes, no-write behavior, missing listings and successful valid favorites.
- Validation: PASS — GitHub Actions #295, **229 tests passed, 0 failed, 0 skipped**; doctor 5 passed / 1 expected .env warning; UI and continuity checks passed.
- WebKit workflow #53: PASS — iPhone 13 emulation, 320px viewport, Hebrew RTL, search and desktop layout.
- Backup ZIP, SHA-256, integrity and clean restore verified. Release: https://github.com/Almogharari/automarket/releases/tag/backup-295-1addccf.
- SHA-256: `9187f36fd9bca51d11809255dbb2a4264f219c80a519ed0c605b558244defb9f`.

- 2026-12-23 — Favorite API listing ID validation
- Favorite creation now rejects missing, non-string, blank and oversized listing IDs with HTTP 400 before querying SQLite.
- Added HTTP regression coverage for numeric, blank, null, object and array IDs, including a no-write assertion.
- Validation: pending GitHub Actions.

- 2026-12-22 — Business tenant self-favorite and alert boundaries
- Public listing collection and detail responses now mark a business listing as owned by the owner, admin and sales team accounts in that tenant, not only the owner login.
- Favorite creation rejects self-favorites across the whole business tenant while preserving independent buyer favorites.
- Added HTTP regression coverage for owner, admin, sales and external buyer behavior, including ownership markers in collection/detail responses and exclusion of own-tenant members from buyer search alerts.
- Validation: GitHub Actions #291 — **228 tests passed, 0 failed**; WebKit workflow #50 passed. Backup ZIP, SHA-256, integrity and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-291-8f87ced.
- SHA-256: `fc361c89565509c55dde25d9a363b5d3b6be0c2d9dcec7a2904e924a8bc46a6c`.

- 2026-12-22 — Bulk inquiry follow-up date validation
- Bulk inquiry updates now validate calendar dates without calling toISOString on an invalid Date, returning HTTP 400 for impossible dates instead of an internal server error.
- Added HTTP regression checks for invalid month and normalized-but-impossible day values; both preserve the inquiry's existing follow-up date.
- Validation: GitHub Actions #265 — **227 tests passed, 0 failed**; WebKit workflow #24 passed. Backup ZIP, SHA-256, integrity and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-265-80635c1.
- SHA-256: `b3c4bec5169651d3b4cd46bbf4957098e3ce84301ed0d29299a51850776b3f77`.

- 2026-12-22 — Origin scheme validation hardening
- CSRF Origin validation now compares protocol as well as host, preventing same-host HTTP/HTTPS scheme confusion.
- Trusted TLS reverse-proxy support is opt-in via TRUST_PROXY=1; deployment documentation requires the proxy to overwrite client-supplied X-Forwarded-Proto and prevent direct public access to the Node service.
- Added regression coverage for scheme mismatch, unchanged user data on rejection, trusted HTTPS proxy acceptance and mismatched forwarded scheme rejection.
- Validation: GitHub Actions #263 — **227 tests passed, 0 failed**; WebKit workflow #22 succeeded. Backup ZIP, SHA-256, integrity and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-263-26a5c21.
- SHA-256: `ea292416b47531732927e621716616c874f67600fa9038bfc5279930baecfeaa`.

- 2026-12-22 — Final verified handoff: AutoMarket security, WebKit and production readiness
- Confirmed admin authorization tests, production preflight, continuity requirements and current documentation.
- Final validation: GitHub Actions #260 — **226 tests passed, 0 failed**; all workflow steps succeeded. WebKit workflow #19 passed iPhone 13 emulation, 320px viewport, RTL, desktop layout and JavaScript error checks.
- Backup ZIP, SHA-256, ZIP integrity and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-260-f2ea1f2.
- SHA-256: `7bbb7ae4746e7b7ea006c43c6fad44de0a16ebca21a71ef7937c05416f463824`.

- 2026-12-22 — WebKit responsiveness, form initialization and production readiness
- Fixed mobile and desktop horizontal page overflow; WebKit verifies iPhone 13 emulation, 320px narrow viewport, RTL, search input and desktop layout.
- Fixed a temporal-dead-zone reference to the seller listing form that caused uncaught WebKit JavaScript errors during page initialization.
- Added a separate mobile WebKit browser workflow using the official Playwright container.
- Added admin-route authorization regression tests and production environment preflight/documentation.
- Validation: GitHub Actions #259 — **226 tests passed, 0 failed**; all workflow steps succeeded. WebKit workflow #18 succeeded. Backup ZIP, SHA-256, integrity and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-259-b93cb2e.
- SHA-256: `914fe14862752a5082723b2b36f14f5c24bf01ac48c82fda932f2927f2e5e4f5`.

- 2026-12-22 — Rejected malformed IDs in bulk inquiry actions
- Bulk inquiry assignment and bulk update now reject the entire request when any supplied ID is empty, non-string or oversized, rather than silently dropping invalid entries and mutating the remaining valid inquiries.
- Added HTTP regression coverage proving malformed mixed-ID requests return 400 and preserve existing assignments and inquiry status.
- Validation: PASS — GitHub Actions #239, **222 tests passed, 0 failed**; all workflow steps succeeded. Backup ZIP, SHA-256, integrity and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-239-ce3343a.
- SHA-256: `e1196f1b8460e000bce511cad6e0f779addf6aa0a77f7de440ed733d4dad482d`.

- 2026-12-22 — Team inventory task tenant-isolation regression coverage
- Added HTTP coverage for owner/admin task visibility, rejection of cross-business task updates and creation, and sales-role restrictions. Existing authorization behavior is preserved.
- Validation: PASS — GitHub Actions #237, **222 tests passed, 0 failed, 0 skipped**; backup ZIP, SHA-256, integrity and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-237-ef7bbab.
- SHA-256: `e056d2b7c992c0ee34fa233ba54efde99b40e647ecd5924b70a70a56f11149cb`.

- 2026-12-22 — Corrected business-scoped inquiry metrics
- Team admins now receive top-listing inquiry metrics for the owning business rather than an empty result caused by filtering with the admin's personal user ID.
- Added an HTTP regression test for business-admin metrics and tenant-scoped listing aggregation.
- Validation: PASS — GitHub Actions #235, **221 tests passed, 0 failed, 0 skipped**; doctor, UI and continuity checks passed. Backup ZIP, SHA-256, integrity and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-235-303bc40.
- SHA-256: `6c2c02b1510d0e3b6a9dcdc369171871e81330893552dba61d644300bb72bcfe`.

- 2026-12-22 — Prevented business self-inquiries
- Inquiry creation now resolves the actor's business tenant before checking listing ownership. Owners, admins and sales users cannot create buyer leads for listings owned by their own business.
- Added HTTP regression coverage for all three roles and verified that no inquiry records are persisted.
- Validation: PASS — GitHub Actions #233, **220 tests passed, 0 failed, 0 skipped**; doctor, UI and continuity checks passed. Backup ZIP, SHA-256, integrity and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-233-0f874a5.
- SHA-256: `d71a2fa820da92b0fd02eb456106fcd86f6b337b4f0ab18948bd08b9362a67f8`.

- 2026-12-22 — API request-body hardening
- Malformed JSON and valid JSON values that are not objects now return HTTP 400 with `invalid_json_body`, rather than surfacing as HTTP 500 or reaching route logic.
- Added five HTTP regression cases and verified no team invitation is written for invalid bodies.
- GitHub Actions #230: `npm run validate` PASS — **219 tests passed, 0 failed, 0 skipped**; doctor, UI and continuity checks passed. Backup ZIP, SHA-256, integrity and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-230-d8a0243.
- SHA-256: `94cf04c5bf12d43db89a271b6a1ce7e841ddd55badba292bcde8172627fe920a`.

## 2026-12-22 — buyer and seller acceptance journey expansion
- Expanded the integrated buyer/seller journey with seller inventory retrieval and listing pause/resume management.
- Verified paused listings disappear from public search and resumed listings remain private until admin review republishes them.
- Product version remains 4.9.69. GitHub Actions #228: `npm run validate` PASS — **218 tests passed, 0 failed, 0 skipped**; doctor, UI and continuity checks passed. `npm run backup` and `npm run verify-backup` PASS — SHA-256, ZIP integrity and clean-restore contents verified. Release: https://github.com/Almogharari/automarket/releases/tag/backup-228-feed7d2. SHA-256: `53473a189d912dfd8a3a1d5cc42684da7c3efbff2bb49c115b7ad5b8b6d400cf`.

## 2026-12-21 — per-account listing report rate limit
- Limited signed-in accounts to five listing reports per 15-minute window to reduce report spam.
- The limit is scoped per account, so one buyer cannot exhaust another buyer's reporting allowance.
- Added HTTP regression coverage for the threshold and account isolation.
- Product version advanced to 4.9.69; validation and backup are included in GitHub Actions #228 (218 passed, 0 failed, 0 skipped).

## 2026-12-21 — block self-reporting through business team accounts
- Listing reports now resolve the reporter's business owner ID before checking whether the report targets the reporter's own listing.
- Business owners and team members can no longer create reports against their own business listings; independent buyers can still report them.
- Added HTTP regression coverage for owner, sales-member and independent-buyer behavior.
- Product version advanced to 4.9.68.
- GitHub Actions #222: `npm run validate` PASS — **217 tests passed, 0 failed, 0 skipped**; doctor, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean-restore contents verified.
- Verified release: https://github.com/Almogharari/automarket/releases/tag/backup-222-66d0436.
- SHA-256: `7fb6d7ae7237da982b1111daf4fa8795394d24a6c63cd68cf511a039b4d648b8`.

## 2026-12-20 — prevent team members being converted into business owners
- Admin package assignment and plan-request approval now reject business conversion while the account belongs to another business team.
- Rejection is atomic: the member remains in the original team, account type is unchanged, and an upgrade request stays pending for an admin to resolve after team membership is removed.
- Added HTTP regression coverage for both admin conversion paths.
- Product version advanced to 4.9.67.
- GitHub Actions #219: `npm run validate` PASS — **216 tests passed, 0 failed, 0 skipped**; doctor 5 passed / 1 expected missing-local-.env warning, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean-restore contents verified.
- Verified release: https://github.com/Almogharari/automarket/releases/tag/backup-219-6d8c203.
- SHA-256: `7cd41d5055447b2e8966cf3ef961ca7e399554fd8b58b87b75e15dc34678a5bc`.

## 2026-12-20 — prevent business owners joining another business team
- A business owner account can no longer accept a team invitation for a different business, preventing its own business listings and permissions from being remapped to another tenant.
- Added HTTP regression coverage proving the invitation remains unused and no membership is created.
- Product version advanced to 4.9.66.
- GitHub Actions #213: `npm run validate` PASS — 215 tests passed, 0 failed, 0 skipped; doctor, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean restore verified.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-213-e3f417c.
- SHA-256: `8ffab1b1c13410f4b41142e02debb2392474f4625ba22d9d8f4a8da66e7f49c6`.

## 2026-12-20 — exclude business team visits from listing analytics
- Listing view tracking now resolves the viewer's business owner ID, so owner/admin/sales team members cannot inflate external view counts on their own business listings.
- Added HTTP regression coverage proving a sales member's visit is rejected and does not create a view row.
- Product version advanced to 4.9.65.
- GitHub Actions #210: `npm run validate` PASS — 215 tests passed, 0 failed, 0 skipped; doctor, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean restore verified.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-210-aab585f.
- SHA-256: `f7a66e96f0933b3d217cb23ad8550584aaa95a86fc856de989b6fe7722443666`.

## 2026-12-20 — mobile layout readiness regression
- Added static regression coverage for viewport scaling, Hebrew RTL, narrow-screen breakpoint, iPhone safe-area insets, touch interaction and reduced-motion behavior.
- GitHub Actions #207: `npm run validate` PASS — 215 tests passed, 0 failed, 0 skipped; doctor, UI and continuity checks passed.
- Backup and clean restore verified: https://github.com/Almogharari/automarket/releases/tag/backup-207-e058cd0.
- SHA-256: `8f1588e6b4a3a461be3ad24e76ce5a0c0ee0f41b5853703d95409444d6cae7d1`.
- Documentation and backup verification completed in GitHub Actions #208; latest verified archive: https://github.com/Almogharari/automarket/releases/tag/backup-208-7e9e449.
- Real iPhone/Safari device testing remains open.

## 2026-12-20 — restrict plan management to business owners
- Team members (admin and sales) can no longer read plan/seat data or create/read plan-upgrade requests for their separate member accounts.
- Added HTTP regression coverage proving both roles receive 403 and cannot create plan requests; the business owner retains plan access.
- Product version advanced to 4.9.64.
- GitHub Actions #203: `npm run validate` PASS — 214 tests passed, 0 failed, 0 skipped; doctor, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean restore verified.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-203-ae7e209.
- SHA-256: `a08e45f6a0d9253b232c0468c7405dfa3fa68f0d25d2721e0c2983576483b245`.

## 2026-12-20 — simplify team API data exposure
- Removed employee performance metrics and assigned-count aggregates from the team API because the UI does not use them and they exceed the simple account-user permissions model.
- Sales members now receive only their own basic membership record; seat administration data and pending invites remain limited to owners/admins.
- Added HTTP regression coverage for owner and sales responses.
- Product version advanced to 4.9.63.
- GitHub Actions #200: `npm run validate` PASS — 214 tests passed, 0 failed, 0 skipped; doctor, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean restore verified.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-200-87dd833.
- SHA-256: `f3cc91b256154c613fce48c11ef05a0a4372bf93fa684b1f670087b13d501cc3`.

## 2026-12-20 — photo upload rate limiting
- Added a per-business and per-IP limit of 30 photo upload attempts per 15-minute window before reading the upload body.
- Added HTTP regression coverage proving the 31st attempt is rejected with 429 and does not create additional image records.
- Product version advanced to 4.9.62.
- GitHub Actions #197: `npm run validate` PASS — 214 tests passed, 0 failed, 0 skipped; doctor, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean restore verified.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-197-06d1693.
- SHA-256: `1770da12b3737f06826d23d28724a8eb9d282f48e1f5d7ea7569b1a86ea5e35b`.

# AutoMarket — Change Log

## 2026-12-20 — photo upload publication-race hardening
- Recheck listing ownership and deletion state inside the upload transaction after the request body has been received.
- Use the transactionally current listing status so a photo uploaded while a listing is being published returns it to review instead of leaving the new photo publicly published without review.
- Added an HTTP regression that changes a pending listing to published while the upload body is being read.
- Product version advanced to 4.9.61.
- GitHub Actions run #193: `npm run validate` PASS — 213 tests passed, 0 failed, 0 skipped; doctor, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean restore verified.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-193-1218b2d.
- SHA-256: `b4862cd12c2f9e7fd953ae500ee0afef9390ef7ef347d83f7028b2b1fd4251a9`.


## 2026-12-19 — strict bulk listing input validation
- Bulk price and status endpoints reject malformed listing IDs instead of silently filtering invalid values and applying a partial request.
- Added HTTP regression assertions proving malformed requests leave listing price, price history and status unchanged.
- Product version advanced to 4.9.60.
- GitHub Actions run #191: `npm run validate` PASS — 212 tests passed, 0 failed, 0 skipped; doctor, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean restore verified.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-191-f9c8331.
- SHA-256: `34883c348982673a58e1035c026187e4dede8c273670ffad4f94182bf1416d50`.


## 2026-12-19 — seller inquiry access and tenant isolation coverage
- Added HTTP regression coverage for business-scoped inquiry reads, sales-member assigned-only visibility, mixed-tenant bulk assignment and bulk status/priority updates, and sales-role restrictions on bulk updates and full inquiry export.
- Confirms mixed-tenant requests are rejected without changing the business-owned inquiry or creating a foreign assignment.
- GitHub Actions run #183: `npm run validate` PASS — 212 tests passed, 0 failed, 0 skipped; backup ZIP, SHA-256, ZIP integrity and clean restore passed.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-183-8dddbbc.
- No product behavior or package version changed.

# AutoMarket — Change Log

## 2026-12-19 — atomic bulk listing authorization regression
- Added HTTP integration coverage for mixed-tenant bulk price and bulk status requests.
- The test verifies that including even one listing from another business rejects the entire request and leaves the current business listing, price history and foreign listing unchanged.
- No product behavior or package version changed; this closes a regression-coverage gap in existing transactional authorization logic.

## 2026-12-19 — CSRF Origin guard coverage
- Moved the same-origin check to the start of request routing so every state-changing endpoint, including earlier team and seller-profile routes, is protected before its handler runs.
- Added HTTP regression coverage for foreign-Origin attempts against team invitation creation/acceptance/revocation, member removal and seller-profile updates; asserted no state mutation occurs.
- Preserved support for same-origin requests and requests without an Origin header.
- GitHub Actions run #179: `npm run validate` PASS — 210 tests passed, 0 failed, 0 skipped; backup ZIP, SHA-256, ZIP integrity and clean restore passed.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-179-74b9176.

---

## 2026-12-19 — Team management authorization regression coverage
- Added HTTP-level authorization coverage for team invitation revocation and member removal.
- Verified cross-business invitation/member isolation, sales-role denial, admin peer-admin restriction, self-removal denial, and owner authority to remove an admin.
- No product authorization behavior was changed; the new tests lock down the existing role and tenant boundaries.
- GitHub Actions run #177: `npm run validate` PASS — 208 tests passed, 0 failed, 0 skipped; backup ZIP, SHA-256, ZIP integrity and clean restore passed.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-177-e3909d9.

---

## 2026-12-19 — Buyer acceptance journey coverage
- Extended the existing end-to-end seller-to-buyer journey to verify that a signed-in buyer can save the published vehicle to favorites and retrieve it from the favorites list.
- Verified the buyer can retrieve the inquiry they sent, alongside the existing seller inbox, tenant-isolation and seller notification assertions.
- GitHub Actions run #173: `npm run validate` PASS — 207 tests passed, 0 failed, 0 skipped; backup ZIP, SHA-256 and clean restore passed.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-173-a3a1a61.

---

## v4.9.59 — saved-search alert accuracy
- New-listing alerts now use the same Unicode/niqqud normalization and all-query-terms matching as public search, preventing alerts for listings that match only part of a multi-word query.
- Added an end-to-end regression proving Hebrew niqqud is normalized and partial-token matches do not trigger alerts.
- Validation: PASS — 206 tests, 0 failed, 0 skipped; continuity and clean-restore backup passed. Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-155-b85951d.

## v4.9.58 — manage saved searches
- Buyers can replace the filters in an existing saved search from the current search, with an explicit confirmation before overwriting.
- Saved searches can be renamed and their new-listing alerts can be paused or re-enabled from the account area.
- The API restricts changes to the owning account, validates filter ranges and enum values, rejects empty filter sets and keeps existing data unchanged on invalid requests.
- Expanded regression coverage for owner updates, cross-account isolation, anonymous access, invalid alert values and rejected empty filters.
- Validation: PASS — 206 tests, 0 failed, 0 skipped; UI and continuity checks passed.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-139-fabd943 (ZIP, SHA-256, integrity and clean restore verified).

## v4.9.57 — one-step saved searches from search results
- Connected the existing "שמירת החיפוש" control to the authenticated saved-search API; buyers can name and save the current filters without navigating away.
- Added the same save action to the no-results state, where it also offers alerts for future matching listings.
- Logged-out buyers are directed to sign in; the saved-search API continues to enforce filter validation and the 20-search account limit.
- Added regression assertions for the toolbar action, empty-results action and login handoff.
- GitHub Actions validation passed: 205 tests, 0 failures; UI and continuity checks passed. The v4.9.57 ZIP, SHA-256, ZIP integrity and clean-restore verification passed.

## v4.9.54 — duplicate price-reference card fix
- Removed the duplicate Ministry of Transport public price-reference card from the vehicle registry section.
- Strengthened regression coverage to require exactly one card and one link.

## v4.9.54 — Government market-price reference
- Added a direct link to the Ministry of Transport's public "מחירון העם" service beside the vehicle-registry lookup.
- Added clear disclosure that the reference is based on reported transactions and may be incomplete or unverified; it is a comparison aid, not an AutoMarket valuation or guaranteed transaction price.
- Added regression coverage for the official link and disclosure.

## v4.9.54 — Government market-price reference
- Added a direct link to the Ministry of Transport's public "מחירון העם" service beside the vehicle-registry lookup.
- Added concise disclosure that the public price reference is based on reported transactions and may be incomplete or unverified; it is a comparison aid, not an AutoMarket valuation or a guaranteed transaction price.
- Added regression coverage for the link and disclosure.

# AutoMarket changelog

## v4.9.53 — price reduction discovery
- Added public search sorting that prioritizes listings whose latest recorded price-history entry is a genuine reduction and still matches the current asking price.
- Search results expose the previous asking price only when the latest history entry proves a current reduction; price increases and initial publication entries are not shown as discounts.
- Listing cards display the previous asking price, current asking price, and absolute and percentage reduction, explicitly labeled as an asking-price change rather than a valuation.
- Added HTTP regression coverage for sorting and false-positive prevention, plus UI assertions for transparent price-drop presentation.
- GitHub Actions validation passed: 199 tests, 0 failed; UI and continuity checks passed (one expected missing-local-.env warning).
- Versioned ZIP, SHA-256 sidecar, ZIP integrity and clean-restore verification passed. Every push to main triggers this backup workflow; a daily scheduled backup was added.

## v4.9.52 — Restore latest searchable seller-edit UI and dynamic year limits
- Updated continuity and backup operations: GitHub main/workspace is the canonical source; Library ZIP copies are secondary. GitHub Actions validates, persists and publishes versioned backups automatically.
- Restored public/index.html from the v4.9.52 standalone preview preserved in the Library; served source and versioned preview are byte-identical.
- Seller edit form uses searchable make, model and city pickers, matching the listing form and retaining free-text values.
- Year input maximum is set dynamically to the current year plus one across listing forms.
- Added regression assertions for seller-edit pickers and dynamic year limits; synchronized package, server health/startup and smoke-test version assertions.
- Recovery boundary: the only complete source workspace available was v4.9.48. This release restores the 4.9.52 UI artifact onto that verified backend/source baseline; intermediate backend changes from 4.9.49–4.9.52 are not claimed.

## v4.9.48 — Full acceptance regression for physical listing-photo cleanup
- Extended the HTTP listing-deletion lifecycle test to create a real uploaded image file and matching database record.
- Verified successful deletion removes the image metadata and physically unlinks the image file only after the deletion transaction commits.
- Re-ran the full automated validation suite; browser/device/production checks remain explicitly unverified.

## v4.9.48 — Transactional seller listing deletion and audit accuracy

- Seller deletion now runs as one SQLite write transaction: the current status is read under the write lock, the tombstone and audit event are committed together, and attached image records are removed in the same transaction.
- The deletion audit records the real prior listing status instead of the misleading generic value `active`.
- Added HTTP lifecycle coverage for public visibility before/after deletion, private detail denial, accurate audit values and repeat-delete behavior.
- Uploaded image files are removed only after the database transaction commits, avoiding file cleanup when the database operation rolls back.

## v4.9.45 — Buyer-to-seller journey integration coverage

- Added a complete HTTP integration journey: seller creates a vehicle listing, admin review publishes it, the public buyer search and detail endpoints expose it, a buyer sends an inquiry, and the seller receives it in the simple inbox and notification feed.
- Added cross-account assertions: unrelated sellers cannot see another seller’s inquiry, and anonymous users cannot access the seller inbox.
- The test uses isolated test accounts and cleans up inquiry, notification, listing and session records after execution. No new CRM workflow or external integration was introduced.

## v4.9.44 — Account-isolated seller draft autosave

- Debounced local draft saves now capture the originating account ID and form snapshot when scheduled; a delayed callback cannot write one seller’s data under another seller’s key.
- Switching between signed-in accounts or logging out resets the seller form, local photo selections and wizard position before initializing the next account’s draft.
- Added regression coverage for account-bound delayed saves and account-switch form/photo cleanup.
- Recovery note: source was rebuilt from the newest complete Library workspace archive available (v4.9.33). Conversationally described v4.9.34–v4.9.43 source archives were not present; their changes are not represented as recovered unless independently present in this source tree.

# Changelog

## v4.9.33 — Seller tenant authorization audit
- Added HTTP integration coverage across seller listing reads, edits, deletion, status changes, photo upload/order/removal and direct media URLs.
- Verified owner/admin access within one business, sales-role restrictions, and denial of cross-business listing/photo access.
- Added quota-isolation coverage proving listing usage is counted independently for each seller account.
- No authorization defect was reproduced in the audited routes; this release strengthens regression protection without changing marketplace behavior.


## v4.9.32 — Private unpublished listing photos
- Direct photo URLs now return 404 for anonymous and unrelated viewers while a listing is pending review, needs changes, paused or otherwise unpublished.
- The seller account owner and authorized business admins can still preview their own unpublished listing photos; published photos remain public, and deleted listings remain inaccessible.
- Private image responses use `private, no-store`; published image caching is unchanged.
- Added HTTP regression coverage for anonymous, owner, unrelated-account, paused, published and deleted states.


## v4.9.32 — Git-clean backup integrity
- Backup creation now refuses to package a dirty or untracked working tree; every archive must correspond exactly to a committed Git revision.
- Clean-restore verification now checks that the extracted Git working tree is clean, in addition to commit identity, release manifest, required files and preview/source identity.
- Added regression checks for both refusal and restored-tree cleanliness. No marketplace features or seller workflows were added.


## v4.9.30 — Clean-restore backup verification
- Strengthened backup verification to extract into a fresh temporary directory and validate the embedded release manifest, restored Git commit, required source/docs/tests and preview/source identity.
- Backup creation now invokes the restore verifier automatically; a ZIP is not reported as verified based on checksum and archive integrity alone.


## v4.9.27 — Recovered seller review and mobile marketplace UI
- Recovered the v4.9.27 frontend from the Library preview and synchronized it into the source workspace.
- Restored explicit seller review and confirmation before listing submission, including invalidation after edits and duplicate-submit protection.
- Restored responsive mobile search controls, mobile comparison cards, detail quick navigation and managed-photo upload status UI from the v4.9.27 preview.
- Backend remains based on the latest complete source ZIP available in the Library (v4.9.19); no unverified backend changes are represented as completed.

## v4.9.28 — executable continuity verification
- Added `npm run continuity-check` and made it part of `npm run validate`.
- The continuity check verifies required handoff artifacts, health/startup/footer version alignment, and byte-identical preview/source files.
- Added a regression test so package scripts, release metadata and preview identity cannot silently drift.
- Kept the seller lifecycle and marketplace scope unchanged; this release closes a recovery-process gap discovered during the v4.9.27 restore.


## v4.9.29 — product stabilization and account simplification
- Grouped secondary buyer/account tools and session controls under a collapsed “עוד באזור האישי” section; kept the three primary seller actions visible.
- Corrected new-listing photo upload progress and partial-success messages so uploaded/failed counts are interpolated instead of shown as literal placeholders.
- Added regression coverage for the simplified account navigation and accurate upload feedback.
- Synchronized release metadata, preview and handoff documents. No new CRM workflows or operational dashboards were added.

## v4.9.46 — Concurrent listing quota protection
- Added an HTTP concurrency regression test that submits two listing creations simultaneously when a private seller has one remaining slot.
- Confirms exactly one request succeeds, the other receives `listing_quota_reached`, and the persisted inventory remains exactly at the five-listing quota.
- No package limits or seller workflows changed.


## v4.9.73 — public search seller-contact privacy regression
- Extended the public listing detail acceptance journey to verify that public search results never expose seller phone, email, password or session-token fields.
- Validation: PASS — 275 tests, 0 failed, 0 skipped; doctor 5 passed / 1 expected missing-local-`.env` warning; UI structural check, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #203 passed (iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught errors); physical iPhone/Safari remains untested.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-450-259ab99.


## v4.9.73 — Buyer favorites privacy and availability regression
- Added HTTP coverage for account-isolated favorites, seller tenant self-favorite denial, buyer-private notes/status/target prices, owner-only deletion and invalid target-price rejection.
- Favorites are explicitly rejected for pending-review, paused and sold listings.
- Validation: **283 tests passed, 0 failed, 0 skipped**; doctor 5 passed / 1 expected missing-local-`.env` warning; UI, continuity, production container health and persistent storage passed.
- Mobile WebKit passed (iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught errors); physical iPhone/Safari remains untested.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-520-f9da11a.


## v4.9.73 — Saved-search apply request regression
- The browser test now activates the visible saved-search Apply button, waits for the actual `GET /api/listings` request containing the saved Toyota and Haifa filters, verifies HTTP 200 and a valid results array, and then checks restored URL/form state.
- Validation: WebKit PASS; **286 tests passed, 0 failed, 0 skipped**; doctor 5 passed / 1 expected CI warning; production container health and persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Verified backup: [backup-541-68f8e30](https://github.com/Almogharari/automarket/releases/tag/backup-541-68f8e30).


## v4.9.73 — Seller listing editor visible-action regression
- Seller browser acceptance now opens the editor by clicking the visible “עריכת מודעה” control on the seller listing card, rather than invoking an internal JavaScript function.
- The journey continues to verify save, moderation re-review and public visibility behavior.
- Validation: WebKit PASS; **286 tests passed, 0 failed, 0 skipped**; doctor 5 passed / 1 expected CI `.env` warning; production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Verified backup: [backup-543-a8dc087](https://github.com/Almogharari/automarket/releases/tag/backup-543-a8dc087).


## v4.9.73 — Saved-search visible-control and mobile filter-state regression
- Buyer browser acceptance now creates saved searches through the visible Save button and verifies the persisted record, alert pause/resume, rename, Apply request and restored search filters, update-filter and Delete actions through visible controls.
- Mobile browser coverage explicitly handles the advanced-filter panel collapsing after search application and reopens it only when hidden.
- Validation: WebKit PASS; **286 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 1 expected CI `.env` warning; UI/continuity, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Verified backup: [backup-551-03a7d57](https://github.com/Almogharari/automarket/releases/tag/backup-551-03a7d57). SHA-256: `ddb40591521591d6069378319060442dd908a84082507dd50167a0b04373aebd`.


## 2026-12-31 — Listing report cancellation safety
- Report prompt cancellation and empty input now exit without submitting a report; invalid reason values are rejected before submission.
- WebKit coverage exercises the visible buyer report control, cancellation no-op, valid report creation and admin resolution. GitHub Actions validation pending.

- Synchronized the standalone v4.9.73 preview with the served HTML after the backup continuity check correctly rejected a stale preview. Validation retry pending.

- Scoped the report browser journey to the main listing results because the same listing can also appear in recently viewed cards. WebKit rerun pending.

- Restored the native browser prompt before the listing-report UI journey; the preceding saved-search rename stub had otherwise intercepted report-reason input. WebKit rerun pending.

- Made the report browser journey deterministic: native prompt dismissal remains tested, while the successful visible-control submission uses controlled prompt responses and verifies the real HTTP 201 result.

- Updated the cancellation browser test to simulate Cancel by returning `null` from a prompt stub, avoiding WebKit's non-configurable global prompt behavior.


## 2026-12-31 — Listing report cancellation safety — verified
- Fixed accidental first-reason submission when the buyer cancels the report-reason prompt; empty and invalid selections now stop safely.
- Visible buyer report action tested end-to-end, including cancellation no-op, valid report submission and administrator resolution.
- WebKit #309 PASS; backup #559: 286 passed, 0 failed, 0 skipped; production container, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup: [backup-559-ef0bb85](https://github.com/Almogharari/automarket/releases/tag/backup-559-ef0bb85). SHA-256: `a0f1df8afb6b23f124f93edec0003ba1aa80e02cbfa33309e4c11dc00c0d6f4b`.


## 2026-12-31 — Listing report authorization and duplicate protection — verified
- Added automated server security coverage for anonymous access, invalid reason, own-listing report rejection, unpublished listing rejection, accepted third-party published listing, message length cap, and duplicate report prevention with no extra database writes.
- GitHub Actions mobile WebKit run #53039149105: **PASS** — mobile iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught page errors.
- GitHub Actions backup run #53039149114: **287 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning because CI intentionally has no local `.env`; UI and continuity checks passed; production container startup/health, persistent database/upload storage, ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup #561: [backup-561-5b92b91](https://github.com/Almogharari/automarket/releases/tag/backup-561-5b92b91). Workspace ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,286,664 bytes; SHA-256: `c440f5808893b383cb00244904b164192743999e6a5bd387f897de96874faba5`.
- App version remains v4.9.73. No production deployment or paid provider was activated.
