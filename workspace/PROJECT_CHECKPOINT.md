## 2027-01-02 — chunked photo-upload size enforcement verified (backup #568)

- Added a streaming regression for authenticated photo uploads using chunked transfer encoding without a `Content-Length` header. The request exceeds the 5 MiB upload limit and must return HTTP 413 `body_too_large`; the test confirms no image metadata row or partial upload file remains.
- GitHub Actions WebKit run **53298858513: PASS** — all workflow steps passed; mobile and desktop WebKit checks passed, including iPhone 13 emulation, Hebrew RTL, 320px viewport and no uncaught browser errors. This is emulation, not physical iPhone/Safari testing.
- GitHub Actions backup run **53298858531: PASS** — **290 tests passed, 0 failed, 0 skipped**; doctor 5 passed with 1 expected warning because CI intentionally has no local `.env`; UI and continuity checks passed; production container startup/health and persistent storage passed; ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup: [backup-568-2bfb142](https://github.com/Almogharari/automarket/releases/tag/backup-568-2bfb142). ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,293,169 bytes. The release includes the matching `.sha256` file.
- Code commit: `2bfb1428f331364aa58c59be09f317b0fea0418e`. App version remains v4.9.73. No public deployment or paid service activation.

## 2026-12-30 — buyer favorites removal UI acceptance verified (backup #535)

- Latest test commit: `2c75764ff43097ad014f6e2f2b07d6ed205f8cab` — added a WebKit browser journey that removes a saved vehicle through the buyer favorites UI, confirms the DELETE response, verifies the card disappears, checks the account API and confirms removal persists after reload.
- GitHub Actions WebKit run **52844674240: PASS** — full buyer/seller journey, favorite removal, listing lifecycle notifications, iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught browser errors. This is emulation, not physical iPhone/Safari.
- GitHub Actions backup run **52844674422: PASS** — **286 tests passed, 0 failed, 0 skipped**; doctor 5 passed with 1 expected warning because CI intentionally has no local `.env`; production container startup/health and persistent storage passed; ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup: [backup-535-2c75764](https://github.com/Almogharari/automarket/releases/tag/backup-535-2c75764). ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,266,624 bytes; SHA-256 `fa2f7dc24317215f7b12aeb5ef787baa1404cc9d119da9e0f7fa1f2d5f2d47ae`.
- App version remains v4.9.73. No public deployment or paid service activation.

## 2026-12-30 — inspection-center buyer browser journey verified (backup #532)

- Latest main commit: `efcd50ef5d4c5d346a1f481d727cfc954760e583` — extended WebKit browser acceptance to open a public listing, search inspection centers from the buyer detail view, and verify rendered center name, distance, navigation link, provider attribution and completeness notice. Buyer inquiry selectors are scoped to the listing-card region after opening detail view to avoid duplicate-ID ambiguity.
- GitHub Actions WebKit run **52842316631: PASS** — the full iPhone 13 browser-emulation flow passed, including the inspection-center finder, Hebrew RTL, search, 320px viewport, desktop layout and no uncaught page errors. This is not physical iPhone/Safari testing.
- GitHub Actions backup run **52842316585: PASS** — **286 tests passed, 0 failed, 0 skipped**; doctor 5 passed with 1 expected warning because CI intentionally has no local `.env`; production container startup/health and persistent storage passed; ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup: [backup-532-efcd50e](https://github.com/Almogharari/automarket/releases/tag/backup-532-efcd50e). Workspace ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,264,350 bytes; SHA-256 `82e0b63754578ee5cb4227df2550f421c385c228e52895b5249449549ea2e071`.
- Application version remains v4.9.73. No public deployment, paid service or external provider activation.

## 2026-12-30 — inspection-center radius filtering verified (backup #528)

- Latest application commit: `e2c8de2d47a349d00311c6fd7eb1c1e4d1b938ed` — invalid latitude/longitude values and results beyond the requested inspection-search radius are now discarded before returning results.
- Added regression fixtures for missing coordinates, out-of-range coordinates and a provider result outside the selected radius.
- GitHub Actions backup run **52841053963: PASS** — **286 tests passed, 0 failed, 0 skipped**; doctor 5 passed with 1 expected warning because CI intentionally has no local `.env`; UI structural and continuity checks passed; production container startup/health and persistent storage passed; ZIP integrity, SHA-256 and clean restore passed.
- GitHub Actions WebKit run **52841054047: PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px viewport, desktop layout and no uncaught page errors. This is browser emulation, not physical iPhone/Safari testing.
- Permanent backup: [backup-528-e2c8de2](https://github.com/Almogharari/automarket/releases/tag/backup-528-e2c8de2). Workspace ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,260,926 bytes; SHA-256 `7807884daad05cd2da2685019a32a3d4e26696a6d1a3fbbd6efda2a5eb275508`.
- Application version remains v4.9.73. No public deployment, paid service or external provider activation.

## 2026-12-30 — latest continuity handoff verified (backup #521)

- Latest main commit: `1eb5ea4f8000b5db134e34a0d97d248b6a750249` (documentation-only acceptance handoff; application version remains v4.9.73).
- GitHub Actions WebKit run **52797202901: PASS** — iPhone 13 browser emulation, Hebrew RTL, search input, 320px viewport, desktop layout and no uncaught page errors. This is not physical iPhone/Safari testing.
- GitHub Actions backup run **52797202845: PASS** — **283 tests passed, 0 failed, 0 skipped**; doctor 5 passed with 1 expected warning because CI intentionally has no local `.env`; production container startup/health and persistent database/uploads passed; ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup: [backup-521-1eb5ea4](https://github.com/Almogharari/automarket/releases/tag/backup-521-1eb5ea4). Workspace ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,255,026 bytes; SHA-256 `4c3c5a3fd72c7a1f4e578aab1a5d858b82e7354baf5553407bff87a7914da6fd`.
- The buyer-favorites API security coverage remains at 283 passing tests; this documentation-only commit does not change application code or test behavior.
- No production deployment, paid service or external provider was activated.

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

## 2026-12-28 — seller profile input validation and business account type (verified)
- Hardened seller profile website validation: only parseable HTTPS URLs with a hostname and without embedded credentials are accepted. Invalid values are rejected before any profile write.
- Fixed the authenticated user lookup to include `seller_type`; business profiles now correctly enforce a required operating city. Added HTTP integration coverage for malformed/unsafe URLs, no partial writes after rejection, business city enforcement, and preservation of an existing profile after a rejected update.
- GitHub Actions backup #456: **279 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning because CI has no local `.env`; ZIP integrity, SHA-256, clean restore, production container health and persistent storage passed.
- Mobile WebKit #209: **PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px viewport, desktop layout and no uncaught page errors. This is browser emulation, not physical iPhone/Safari testing.
- Code commit: `e06e96f6388a6a8e95938477756142c4391b95b1`.
- Permanent backup: [backup-456-e06e96f](https://github.com/Almogharari/automarket/releases/tag/backup-456-e06e96f); ZIP SHA-256 `a335e682df5bbe0f789543b0a0f8266df7fc26a84fb429901b1bb28ae5909fb4`.
- Continue consolidated prelaunch acceptance for remaining buyer/seller flows and privacy boundaries. No paid services or public deployment.

## 2026-12-28 — buyer inquiry publication-state boundary (verified)
- Added an HTTP regression proving buyers can submit inquiries only for currently published listings. Pending review, needs-changes, paused, sold and deleted listings reject inquiries without persisting any request; a published listing accepts the inquiry.
- GitHub Actions backup #449: **275 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning because CI has no local `.env`; ZIP integrity, SHA-256, clean restore and production container startup/health with persistent storage passed.
- Mobile WebKit #202: **PASS** — iPhone 13 emulation, Hebrew RTL, search, 320px viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari acceptance.
- Permanent backup: [backup-449-3d5a714](https://github.com/Almogharari/automarket/releases/tag/backup-449-3d5a714); ZIP SHA-256 `fa115dfd06c291b7e6a3ae88ba8ef642e4ebef67482f169e511a6f93d4c48e6f`.
- Code commit: `3d5a71401a97c7232f4ce3e5029b9f4206345afe`. No user-facing feature changes. Continue consolidated prelaunch acceptance of buyer/seller journeys and account boundaries; no paid services or public deployment.

## 2026-12-28 — public listing detail approval boundaries (verified)
- Added an HTTP integration regression for the public listing detail endpoint: pending listings remain inaccessible even to their seller; after admin approval, public detail exposes seller declarations as unverified and does not expose the seller phone; owner-only state is accurate; paused and deleted listings return 404.
- GitHub Actions backup #447: **274 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning because CI has no local `.env`; ZIP integrity, SHA-256, clean restore and production container startup/health with persistent storage passed.
- Mobile WebKit #200: **PASS** — iPhone 13 emulation, Hebrew RTL, search, 320px viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari acceptance.
- Permanent backup: [backup-447-2c545d8](https://github.com/Almogharari/automarket/releases/tag/backup-447-2c545d8); ZIP SHA-256 `00a406aac72318e3886f7f2595aaa54f53e923e5b06367bebdbc1f9b26426b11`.
- Code commit: `2c545d87ed238a3cffbca49f59d4fca357260a86`. No user-facing feature changes. Continue consolidated prelaunch acceptance of buyer/seller journeys and account boundaries; no paid services or public deployment.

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

## Verified continuity handoff — 2026-12-28 — v4.9.73 session revocation boundaries
- Latest verified code commit: `f40960e33c6926b3d81a77b2b2d1ff22f1bc5c36`; application version 4.9.73.
- Extended session security acceptance: logout-all revokes both sessions belonging to the authenticated account while preserving a separate account's active session; anonymous requests remain rejected.
- The previous buyer privacy regression continues to verify account isolation for saved searches, favorites/private tracking and notifications.
- GitHub Actions backup #433: **268 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning (CI has no local `.env`); UI/source and continuity checks passed; production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #187: **PASS** — iPhone 13 emulation, Hebrew RTL, search, 320px viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari acceptance.
- Permanent backup: [backup-433-f40960e](https://github.com/Almogharari/automarket/releases/tag/backup-433-f40960e); ZIP `AutoMarket_v4_9_73_workspace.zip` (5,172,841 bytes), SHA-256 `4bd806faa64a706adb74d90bfde93adde30d219db8155b47eb55f2ad6c433567`.
- Next: continue consolidated prelaunch acceptance for the remaining buyer/seller journeys. No paid services or public deployment.

## Verified continuity handoff — 2026-12-28 — v4.9.73 buyer privacy isolation
- Latest verified code commit: `d8e934df27d177ffcdbfa5be494226813f47a200`; application version 4.9.73.
- Added an end-to-end account-isolation regression covering saved searches, favorites and their private tracking, notifications, and cross-account update/delete/read attempts. Another buyer cannot read or alter another account's private data; owner data remains unchanged.
- GitHub Actions backup #432: **268 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning (CI has no local `.env`); UI/source and continuity checks passed; production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #186: **PASS** — iPhone 13 emulation, Hebrew RTL, search, 320px viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari acceptance.
- Permanent backup: [backup-432-d8e934d](https://github.com/Almogharari/automarket/releases/tag/backup-432-d8e934d); ZIP `AutoMarket_v4_9_73_workspace.zip` (5,171,948 bytes), SHA-256 `bc793a3d01190903415c4dd52b04c416bcb1e6c4470a7eb691f63c331a676fa1`.
- Next: continue prelaunch acceptance with remaining buyer/seller journeys and account/session boundaries. No paid services or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.73 concurrent invitation protection
- Latest verified code commit: `db5e3ba6775a3c1736aada5d0d6f9d319a9605cc`; application version 4.9.73.
- Fixed a race in business-team invitations: duplicate email checks now run again inside the serialized SQLite write transaction, so two simultaneous requests cannot create duplicate pending invitations or reserve two seats for one address.
- Added a concurrent HTTP regression test proving exactly one request succeeds, the other returns `invite_already_pending`, one pending invitation is stored, and only one seat is reserved.
- GitHub Actions backup #431: **267 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning (CI has no local `.env`); UI/source and continuity checks passed; production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #185: **PASS** — iPhone 13 emulation, Hebrew RTL, search, 320px viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari acceptance.
- Permanent backup: [backup-431-db5e3ba](https://github.com/Almogharari/automarket/releases/tag/backup-431-db5e3ba); ZIP `AutoMarket_v4_9_73_workspace.zip` (5,168,344 bytes), SHA-256 `ca543cafa31c497dddd7d21f91919ba67a83915b9829ce83d2922a168bbd87f9`.
- Next: continue consolidated prelaunch acceptance, focusing on remaining account/privacy boundaries and buyer/seller journeys. No paid services or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.72 admin browser lifecycle
- Latest verified code commit: `b8031a29a54ffd672b6b11d7c42feaa0fc78a085`; application version remains v4.9.72.
- WebKit now creates a real report from an authenticated buyer session, resolves it through the admin UI, verifies the success message and queue refresh, and confirms the report is absent from the open queue.
- WebKit now submits a real Premium package request from the seller session, approves it through the admin UI, verifies the success message and queue refresh, and confirms the seller receives the Premium limits: 50 listings and 10 users.
- GitHub Actions backup #425: **266 tests passed, 0 failed, 0 skipped**. Doctor: 5 passed, 0 failed, 1 expected warning because CI has no local `.env`; UI/source and continuity checks passed; production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #179: **PASS** — real buyer report creation/admin resolution and seller Premium request/admin approval, in addition to existing seller/buyer journeys, iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari acceptance.
- Permanent backup: [backup-425-b8031a2](https://github.com/Almogharari/automarket/releases/tag/backup-425-b8031a2); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,951,793 bytes), SHA-256 `0dd7c6df761ecdd51bfd012c6be7ae0039951c0e8344987a1107d3e4e46b1f58`.
- Next: consolidated prelaunch acceptance across account/privacy boundaries, package changes and remaining buyer/seller journeys. No paid services or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.72 admin report lifecycle
- Latest verified code commit: `84aef8a546d60cb306a53c800accb7f08e6398d7`; application version remains v4.9.72.
- Admin report workflow coverage now verifies the real server lifecycle for both outcomes: resolve and dismiss; invalid decisions are rejected without changing state; already closed reports cannot be processed twice; closed reports disappear from the pending queue.
- Admin UI now reports a clear success/failure toast after resolving or dismissing a report, safely encodes report IDs, and refreshes the queue after successful action.
- GitHub Actions backup #423: **266 tests passed, 0 failed, 0 skipped**. Doctor: 5 passed, 0 failed, 1 expected warning because CI has no local `.env`; UI/source and continuity checks passed; production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #177: **PASS** — admin panel invalid-key feedback, listing moderation via UI, reports/package queue loading, existing buyer/seller journeys, Hebrew RTL, iPhone 13 emulation, 320px viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari acceptance.
- Permanent backup: [backup-423-84aef8a](https://github.com/Almogharari/automarket/releases/tag/backup-423-84aef8a); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,948,993 bytes), SHA-256 `e7490180a76fdbc91ac960fecba28616b1b3a41fbc9cbd13255509a2a8750a4b`.
- Next: add browser-level end-to-end report creation/resolution and plan-request approval/rejection using actual seller/buyer sessions, then consolidated prelaunch acceptance. No paid services or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.72 admin moderation browser acceptance
- Latest verified code commit: `f62c69727b6a4eb469259aa0dbe83bead84d541e`; application version remains v4.9.72.
- Extended the WebKit browser journey to use the real admin panel: invalid admin key shows the authorization error; valid admin key loads the pending queue; admin approves the pending Toyota Corolla listing through the UI; the listing disappears from the pending queue and is available publicly; reports and business-package queues load their empty states.
- GitHub Actions backup #419: **265 tests passed, 0 failed, 0 skipped**. Doctor: 5 passed, 0 failed, 1 expected warning because CI has no local `.env`; UI/source and continuity checks passed; production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #173: **PASS** — admin panel invalid-key feedback, listing moderation via UI, reports/package queue loading, existing buyer/seller journeys, Hebrew RTL, iPhone 13 emulation, 320px viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari acceptance.
- Permanent backup: [backup-419-f62c697](https://github.com/Almogharari/automarket/releases/tag/backup-419-f62c697); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,946,725 bytes), SHA-256 `1f767b01f71bffb90499282af1a2eb4bfc540044d3bde86c3d0471d487239e75`.
- Next: extend admin browser acceptance to real report resolution and plan-request approval/rejection journeys, then consolidated prelaunch acceptance. No paid services or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.72 seller package downgrade acceptance
- Latest verified code commit: `a64fc7af81ab58f5845417a2cecae6cea897a1bb`; application version remains v4.9.72.
- Added a package-downgrade regression covering a seller with 16 already-published listings and an over-capacity team: existing listings remain in seller inventory and public search; new listings are blocked at the Basic 15-listing limit; existing members and pending invitations are preserved; an invitation that exceeds the reduced seat limit cannot be accepted until capacity is restored; new invitations are blocked.
- Existing lifecycle behavior is intentionally preserved: pending invitations continue reserving seats after downgrade and can be revoked by the owner to restore capacity. No existing listing, team member or invitation is silently deleted.
- GitHub Actions backup #417: **265 tests passed, 0 failed, 0 skipped**. Doctor: 5 passed, 0 failed, 1 expected warning because CI has no local `.env`; UI/source and continuity checks passed; production container health and persistent storage passed; ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #171: **PASS** — iPhone 13 emulation, Hebrew RTL, search, 320px narrow viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari acceptance.
- Permanent backup: [backup-417-a64fc7a](https://github.com/Almogharari/automarket/releases/tag/backup-417-a64fc7a); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,944,551 bytes), SHA-256 `64527b60c9ec51d430189edcc0cad16db3abeea3a01056c1b081ac40c4617d63`.
- Next: finish admin moderation panel browser/usability acceptance, then run the consolidated prelaunch checklist. No paid services or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.72 admin package-review lifecycle
- Latest verified code commit: `a93ea37863e7a81aaa56705918cf0d7bbac6c203`; application version remains v4.9.72.
- Added admin HTTP integration coverage for package-request review: only pending requests appear in the queue; invalid decisions are rejected; approval atomically updates seller type/package and returns the correct quota (Premium: 50 listings / 10 seats); rejection preserves the existing package and stores the admin note; reviewed requests cannot be processed twice; unknown requests return 404.
- Existing admin authorization tests continue to prove that missing/invalid credentials cannot read or mutate review queues, listings, reports or seller plan requests. Existing protection against promoting a team member to business owner remains covered.
- GitHub Actions backup #415: **264 tests passed, 0 failed, 0 skipped**. Doctor: 5 passed, 0 failed, 1 expected warning (CI has no local `.env`). UI/source, continuity (18 handoff artifacts), production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #169: **PASS** — iPhone 13 emulation, Hebrew RTL, search, 320px narrow viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari acceptance.
- Permanent backup: [backup-415-a93ea37](https://github.com/Almogharari/automarket/releases/tag/backup-415-a93ea37); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,941,285 bytes), SHA-256 `49d8e885394a84e8c9b4c94bca5aefb7c5874646da8633f8ddbf4e362715287c`.
- Next: complete admin-panel usability/acceptance and audit package changes for existing inventory and team-seat consistency. Preserve the simple classifieds product; no CRM expansion, paid services or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.72 package quotas and seat lifecycle
- Latest verified code commit: `bd5b17ffff8a4e061c042cf6c337c2f89e4bb484`; application version remains v4.9.72.
- Business package user seats are enforced server-side: Basic 2, Advanced 5, Premium 10 (including the owner). Pending invitations reserve seats; accepted members continue consuming the same seat; removing a member releases it. Added integration coverage for acceptance, overflow rejection, accepted-invite revocation protection, member removal and replacement invitation.
- Listing quotas are also verified server-side: private 5, Basic 15, Advanced 30, Premium 50 active/pending listings; deleted/rejected/paused/sold listings do not consume slots, and deleting an active listing releases a slot.
- GitHub Actions backup #411: **263 tests passed, 0 failed, 0 skipped**. Doctor: 5 passed, 0 failed, 1 expected warning (CI has no local `.env`). UI/source, continuity (18 handoff artifacts), production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #166: **PASS** — iPhone 13 emulation, Hebrew RTL, search, 320px narrow viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari acceptance.
- Permanent backup: [backup-411-bd5b17f](https://github.com/Almogharari/automarket/releases/tag/backup-411-bd5b17f); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,937,465 bytes), SHA-256 `266821aa92c2e592cf07335769b393b565ef0872129b410e9c13b5b815272fec`.
- Next: continue admin package/permissions acceptance and seller-facing usability checks. Preserve the simple classifieds product; do not expand into CRM. No paid services or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.72 seller team boundary audit
- Latest verified code commit: `e2396dc17bd8775ad43544951a3f54dd6da89e12`; application version remains v4.9.72.
- Added HTTP integration coverage proving sales members see only their own roster entry and no pending invitations; business admins see only their tenant roster; cross-tenant invite revocation does not change the foreign invite; owners cannot remove a member of another business; self-removal is rejected; same-tenant admin can remove a sales member.
- GitHub Actions backup #405: **261 tests passed, 0 failed, 0 skipped**. Doctor, UI/source checks, continuity, ZIP integrity, SHA-256, clean restore, production container health and persistent storage passed.
- Mobile WebKit #160: **PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px narrow viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari acceptance.
- Permanent backup: [backup-405-e2396dc](https://github.com/Almogharari/automarket/releases/tag/backup-405-e2396dc); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,932,907 bytes), SHA-256 `48bdb3413eff4ca54d41da8b656a20f5473e6ee914f99abd12a9282d27a98945`.
- Next: continue auditing business/team permissions and remaining admin/package acceptance. Keep the platform a simple classifieds marketplace; do not expand into CRM. No paid services or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.72 buyer/seller privacy regression
- Latest verified code commit: `d14cf5707366d052e21ec83f93173e0d7238eb46`; application version remains v4.9.72.
- Added an HTTP integration regression proving buyer sent-inquiry history is scoped to the authenticated buyer, anonymous history is denied, sellers cannot mutate another business's inquiry by guessing its ID, notification feeds are account-scoped, and one buyer cannot mark another buyer's notification as read.
- GitHub Actions backup #404: **260 tests passed, 0 failed, 0 skipped**. Doctor, UI/source checks, continuity checks, ZIP integrity, SHA-256, clean restore, production container health and persistent storage all passed.
- Mobile WebKit #159: **PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px narrow viewport, desktop layout and no uncaught page errors. This is emulation, not physical iPhone/Safari acceptance.
- Permanent backup: [backup-404-d14cf57](https://github.com/Almogharari/automarket/releases/tag/backup-404-d14cf57); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,930,100 bytes), SHA-256 `93914bd38d918ce3f7e56b628a619193b78a48305a1cb2bc3d4ef328a108e95b`.
- Next: continue security/authorization audit for account and business boundaries; then complete remaining package, admin and launch-readiness acceptance without adding CRM complexity.
- No paid services or public deployment. Physical iPhone/Safari acceptance remains outstanding.

## Verified continuity handoff — 2026-12-27 — v4.9.72 seller inquiry notification routing
- Latest validated code commit: `d50cab36ff7f1761d83ee7e963e93db2e2e3d6c5`; application version remains v4.9.72.
- Seller inquiry notifications now retain the exact inquiry ID. Selecting “מעבר לפנייה” marks that notification read, opens the seller inbox, and focuses the matching inquiry card (not merely the listing, which may have multiple inquiries).
- Notification schema migration adds nullable `inquiry_id` for existing installations; notification feed remains scoped to the authenticated user. Existing seller inquiry authorization and tenant checks remain in force.
- Mobile WebKit #158: **PASS** — full seller publication and buyer inquiry journey, exact inquiry-notification navigation, read-state verification, status/reminder update and closure. Hebrew RTL, iPhone 13 emulation, 320px mobile and desktop checks passed. Emulation is not physical iPhone/Safari acceptance.
- GitHub Actions backup #403: **259 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning (CI has no local `.env`); UI/source checks, continuity with 18 handoff artifacts, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore all passed.
- Permanent backup: [backup-403-d50cab3](https://github.com/Almogharari/automarket/releases/tag/backup-403-d50cab3); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,926,467 bytes), SHA-256 `72d7288c94bdbf9a6f21510655c1dbb33545b188e6ba9228919d8e8c38ad7cb2`.
- No paid services or public deployment. Physical iPhone/Safari acceptance remains outstanding.

## Verified continuity handoff — 2026-12-27 — v4.9.72 simple seller inquiry follow-up
- Latest main commit: `bb9057c0a3c9c09d30ca730a8ba1321855479014`; application version remains v4.9.72.
- Seller inbox now supports a deliberately simple workflow: direct phone/WhatsApp contact, status update (new/contacted/closed), and an optional follow-up date. It does not add CRM-style private-note editors, contact logs, activity timelines, lead assignments or buyer-update editors.
- Mobile WebKit #151: **PASS** — complete seller registration/listing/photo retry/moderation journey, buyer registration/search/contact, short-message validation, buyer sent history, seller inbox, seller status update, follow-up date, and inquiry closure. Hebrew RTL, iPhone 13 emulation, 320px mobile and desktop checks passed. Emulation is not physical iPhone acceptance.
- GitHub Actions backup #396: **259 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning (CI has no local `.env`); UI/source checks, continuity with 18 handoff artifacts, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore all passed.
- Permanent backup: [backup-396-bb9057c](https://github.com/Almogharari/automarket/releases/tag/backup-396-bb9057c); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,921,183 bytes), SHA-256 `445fdfc892cf817f1f5c01fc695285cfabb5a7d1e8aa5814e97fed902af99ff9`.
- No paid services or public deployment. Physical iPhone/Safari acceptance remains outstanding.

## Verified continuity handoff — 2026-12-27 — v4.9.72 buyer-to-seller contact journey
- Latest code commit: `6ef83422ea53b46965355972a39533679fa543f7`.
- GitHub Actions backup #391: **259 tests passed, 0 failed, 0 skipped**; doctor reported 5 passed, 0 failed and 1 expected warning because CI has no local `.env`; UI/source and continuity checks passed with 18 handoff artifacts; production container health and persistent storage passed; ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #146: **PASS** — browser journey registers a seller, submits a listing and retries a simulated photo-upload failure; admin approval makes it searchable; a separate buyer registers, searches, opens the listing contact form, sees short-message validation, submits an inquiry, and verifies buyer sent-history, seller inbox and seller notification. Existing accessibility, Hebrew RTL, 320px mobile and desktop checks passed. iPhone 13 is emulated, not a physical-device test.
- Permanent backup: [backup-391-6ef8342](https://github.com/Almogharari/automarket/releases/tag/backup-391-6ef8342); workspace ZIP `AutoMarket_v4_9_72_workspace.zip` (4,916,059 bytes) and SHA-256 sidecar.
- App version remains v4.9.72. No paid services or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.72 seller browser publication journey
- Latest verified source commit: `0a10ed226e20cc8b2cb237b87969ef484acde11c`.
- GitHub Actions backup #388: **259 tests passed, 0 failed, 0 skipped**; continuity check passed with 18 handoff artifacts; production container health and persistent storage passed; ZIP integrity, SHA-256 verification and clean restore passed. All backup workflow steps succeeded on retry after a transient GitHub API timeout.
- Mobile WebKit #143: **PASS** — browser-level seller journey exercises registration, required-field blocking, all three publishing steps, live listing preview, preselected photo, quality-review confirmation, submission to pending review, simulated photo-upload failure and successful retry. Existing mobile/desktop and accessibility checks also passed. iPhone 13 is emulated, not a physical-device test.
- Permanent backup: [backup-388-0a10ed2](https://github.com/Almogharari/automarket/releases/tag/backup-388-0a10ed2); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,910,564 bytes) and SHA-256 sidecar.
- Application version remains v4.9.72. No paid services or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.72 seller browser publishing journey
- Latest validated source commit: `0a10ed226e20cc8b2cb237b87969ef484acde11c`.
- GitHub Actions backup #388: **259 tests passed, 0 failed**; doctor, UI checks, continuity, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore all passed.
- Mobile WebKit #143: **PASS** — iPhone 13 emulation plus real browser seller journey: account registration, required-field wizard validation, all three publishing steps, photo selection/preview, live listing preview, quality-review confirmation, listing submission, simulated transient photo-upload failure and successful retry. Mobile/desktop layout, RTL, 320px viewport and no uncaught JS errors also passed. This is browser emulation, not physical iPhone/Safari acceptance.
- Permanent backup: [backup-388-0a10ed2](https://github.com/Almogharari/automarket/releases/tag/backup-388-0a10ed2); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,910,564 bytes).
- ZIP SHA-256: `84afa09d601a3a684c44aa20f5f6c9b209d32c1cbffbc9ba48729a50fd130b5f`.
- New browser coverage exercises the seller-facing publication interface; server integration tests separately verify actual photo storage, pending privacy and publication access control.
- App version remains v4.9.72. No paid services or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.72 seller listing + photo publication
- Latest validated source commit: `a6df253640a9ab210c02b637c319667f1728fb87`.
- GitHub Actions backup #384: **259 tests passed, 0 failed**; doctor 5 passed, 0 failed, 1 expected warning because CI intentionally has no local `.env`; continuity check passed with 18 handoff artifacts; production container health and persistent storage passed; backup ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #139: PASS — iPhone 13 emulation, Hebrew RTL, search input, 320px narrow viewport, desktop layout and no uncaught page errors. This is emulation, not physical-device acceptance.
- Permanent backup: [backup-384-a6df253](https://github.com/Almogharari/automarket/releases/tag/backup-384-a6df253); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,905,622 bytes).
- ZIP SHA-256: `782a34f1fc04c3f8b2e38e5251e7ee369b9ab685aab1748d15117fc1fbb3b536`.
- New end-to-end coverage verifies seller listing creation, photo upload, private preview before approval, public search/photo access only after approval, seller publication notification, and inventory image state.
- App version remains v4.9.72. No paid services or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.72 seller review journey
- Latest validated source commit: `28400dfb95200c8bf0a695bfbe0563feb34a58e9`.
- GitHub Actions backup #382: SUCCESS; seller correction/rejection recovery regression test added and passed. Production container, persistent storage, workspace persistence, permanent ZIP/SHA-256 release and clean restore passed; all workflow jobs and steps succeeded.
- Mobile WebKit #137: PASS — mobile and desktop browser checks completed.
- Permanent backup: [backup-382-28400df](https://github.com/Almogharari/automarket/releases/tag/backup-382-28400df); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,902,119 bytes).
- ZIP SHA-256: `0b91de5b256530596d2c0ede1e011851db89a58fde97faeb0d68deb6e3ef97b3`.
- New end-to-end regression coverage verifies correction request → seller notification → correction/resubmission → rejection notice → rejected-listing edit blocked → corrected replacement listing created and queued for review.
- No paid infrastructure or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.72
- Latest validated source commit: `b2bb68df96134254ae4dc5072e0834cde67107d2`.
- GitHub Actions backup #381: **257 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning because no local `.env` file is present; continuity check passed with 18 handoff artifacts; production container startup/health, persistent SQLite/uploads, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #135: **PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px narrow viewport, desktop layout and no uncaught page errors.
- Permanent backup: [backup-381-b2bb68d](https://github.com/Almogharari/automarket/releases/tag/backup-381-b2bb68d); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,896,693 bytes).
- ZIP SHA-256: `949e9ca0f969173f05d320b4aedb5ab0492999cba9edd6bf0c41c8a8ddd0f4ab`.
- Seller receives an in-app notification when a listing is approved and published. Review notices route to edit/resubmit for corrections, create a corrected listing after rejection, or view the listing after approval; actions mark the notification read.
- No paid infrastructure or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.71
- Latest validated source commit: `30980f7f5e2f801ce5399c1e870ef1149d46d558`.
- GitHub Actions backup #376: **256 tests passed, 0 failed, 0 skipped**; doctor 5 passed with one expected missing-local-.env warning; production container startup/health, persistent SQLite/uploads, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #130: **PASS** — iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught JavaScript errors.
- Permanent backup: [backup-376-30980f7](https://github.com/Almogharari/automarket/releases/tag/backup-376-30980f7); ZIP `AutoMarket_v4_9_71_workspace.zip` (4,680,318 bytes), SHA-256 `5703b66ea3cfbe62ae233c57a95f04e5d6b7e8dfa52d772dfec9108ae7c0d7ec`.
- Seller inventory shows clear next steps for published, pending-review, needs-changes, rejected, paused and sold states. Correction-required listings have a direct edit/resubmit action; rejected listings direct sellers to create a corrected new listing; pending review explains that no action is required.
- The backup workflow's production health check now reads the expected version from `package.json`, avoiding future hardcoded-version drift.
- No paid infrastructure or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.70
- Latest validated application commit: 59c917868fdf53a9cc906405cf6282d4d35b7aa0.
- Backup #370: SUCCESS — 252 tests passed, 0 failed, 0 skipped; production container, persistent database/uploads, clean restore, ZIP integrity and SHA-256 passed.
- WebKit #125: SUCCESS — iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught page errors.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-370-59c9178
- ZIP SHA-256: ed8eaa1d8fd2fc61357d0a05cbb657f5f2bf7adb1dbddaf3ae619a7faf02a337.
- Seller bulk controls are status-aware; select-visible indicates partial selection; filtering resets selection and action eligibility.
- Preview and served HTML are byte-identical. No paid services or public deployment.
- Continue with seller publishing/review journey; don't rebuild completed features.

## Verified continuity handoff — 2026-12-24 — v4.9.70
- Current main handoff commit: 09af6f9d40903cbadc8aa66c6dec885d00ddf3ac.
- Continuity protocol and new-chat handoff instructions were committed; GitHub Actions #334 completed SUCCESS.
- All seven substantive backup workflow steps passed: reconstruct/validate/package, production-container smoke test, persist workspace, publish permanent release and upload secondary artifact.
- Verified release: https://github.com/Almogharari/automarket/releases/tag/backup-334-09af6f9
- Release includes workspace ZIP and SHA-256 sidecar. It contains the handoff documents and full v4.9.70 workspace.
- Latest recorded full application validation remains Actions #325: 241 tests passed, 0 failed, 0 skipped; WebKit #83 passed.
- This handoff/docs-only update does not change application behavior or version.
- Remaining launch blockers: physical iPhone/Safari acceptance; choose/provision hosting, domain, persistent storage and secrets; select/connect payment and email/SMS providers; configure off-site encrypted customer-data backups.
- Continue from GitHub main/workspace. Do not restart or repeat completed work. User does not need local npm.

## מצב מאומת אחרון — 2026-12-24 — v4.9.70
- GitHub Actions #325: **241 בדיקות עברו, 0 נכשלו, 0 דולגו**; כולל חמישה תרחישים חדשים לגיבוי נתונים בטוח.
- Docker Compose, בניית image, הפעלת container ב־Production, health ואחסון SQLite/תמונות מתמשך — עברו.
- WebKit workflow #83 — עבר.
- גיבוי מקור מאומת: [backup-325-c900a0b](https://github.com/Almogharari/automarket/releases/tag/backup-325-c900a0b).
- SHA-256: `fc237f887092f1417050e122c812eff36bc05110d18056d5e3d42dcc7b91bf22`.
- גיבוי נתוני לקוחות: סקריפט מעטפת מאמת הגדרות לפני עצירת האתר ומנסה להפעילו מחדש גם לאחר כישלון בגיבוי.
- פריסה ציבורית, גיבוי off-site, ספק אחסון, דומיין, תשלומים ודוא״ל/SMS עדיין לא הוגדרו.

## מצב מאומת אחרון — 2026-12-24 — v4.9.70
- GitHub Actions #320: **241 בדיקות עברו, 0 נכשלו, 0 דולגו**; כולל חמישה תרחישים חדשים לגיבוי נתונים בטוח.
- Docker Compose, בניית image, הפעלת container ב־Production, health ואחסון SQLite/תמונות מתמשך — עברו.
- WebKit workflow #78 — עבר.
- גיבוי מקור מאומת: [backup-320-d98cb47](https://github.com/Almogharari/automarket/releases/tag/backup-320-d98cb47).
- SHA-256: `61442cb9a9bcc3585d0ab4ef3b1f1940c2ac967c525f93198913046956600f37`.
- גיבוי נתוני לקוחות: סקריפט מעטפת חדש מאמת הגדרות לפני עצירת האתר ומנסה להפעילו מחדש גם לאחר כישלון בגיבוי.
- פריסה ציבורית, גיבוי off-site, ספק אחסון, דומיין, תשלומים ודוא״ל/SMS עדיין לא הוגדרו.

## מצב מאומת — 2026-12-27 — v4.9.70
- Pending validation: seller bulk controls are now status-aware; price/pause require published ads, resume requires paused ads, and sold accepts published/paused ads. Select-visible reflects partial selection. Regression test added.

## מצב מאומת — 2026-12-24 — v4.9.70
- GitHub Actions #310: **236 בדיקות עברו, 0 נכשלו, 0 דולגו**; כולל בדיקות גיבוי ושחזור נתונים מוצפנים.
- Docker Compose, בניית image, הפעלת container ב־Production, health ואחסון SQLite/תמונות מתמשך — עברו.
- גיבוי מקור מאומת: [backup-310-ae4cca3](https://github.com/Almogharari/automarket/releases/tag/backup-310-ae4cca3).
- SHA-256: `c50ce0f57b4c5c90299e7ebf56c83a7a9f5027015c503a6d8a61d11eb2f461f2`.
- נוספו גיבוי ושחזור נתוני לקוחות מוצפנים; נדרש מפתח גיבוי סודי נפרד.
- WebKit workflow #68: עבר.
- גיבוי Off-site, ספק אחסון, דומיין, תשלומים ודוא״ל/SMS עדיין לא הוגדרו.

# AutoMarket — תוכנית עבודה פעילה

הרשימה שומרת גם את המשימות שהושלמו ומציגה אותן בקו חוצה. המשימות הפתוחות מופיעות ללא סימון.

## משימות שהושלמו
- ~~תיבת פניות מוכר פשוטה: שינוי סטטוס, תזכורת לחזרה, התקשרות/WhatsApp, כולל בדיקת דפדפן ועדכון היסטוריית הקונה.~~
- ~~בדיקת דפדפן מקצה לקצה למסע פנייה מקונה למוכר — פרסום ואישור מודעה, חיפוש קונה, אימות הודעה קצרה, שליחת פנייה, היסטוריית פניות הקונה, תיבת המוכר והתראת המוכר. WebKit #146 עבר.~~
- ~~שיפור אזור הרכבים השמורים לקונה — הפרדה בין רשימה ריקה באמת לבין חיפוש/סינון ללא תוצאות, עם קיצור דרך לחיפוש או איפוס מסננים; נוסף regression test.~~
- ~~תיקון שחזור חיפוש קונה לאחר רענון — פרמטרי URL נטענים לפני בקשת המודעות הראשונה; בדיקות WebKit מכסות חיפוש, מסננים, קיצור קטגוריה ושחזור לאחר reload.~~
- ~~הרחבת בדיקות נגישות ב־WebKit — שמות נגישים לקישורים ולכפתורים, alt לכל התמונות, כותרת מסמך ואזור main יחיד; בדיקות מובייל ומחשב עברו.~~
- ~~תיקון זיהוי מודעות העסק בחשבונות צוות — בעלים, מנהל ומכירות מזוהים כבעלי מודעת העסק ברשימות ובמסך הפרטים; חסימת הוספת מודעת העסק למועדפים של משתמשי אותו עסק, תוך שמירה על אפשרות לקונה חיצוני. נוספו בדיקות HTTP.~~
- ~~תיקון אימות תאריך חזרה בפעולת bulk של פניות — תאריכים לא קיימים מוחזרים כ־400 במקום שגיאת שרת; נוספו בדיקות לתאריך בלתי אפשרי ולתאריך בפורמט תקין אך מחוץ ללוח השנה, ללא שינוי נתונים.~~
- ~~הקשחת Origin נגד CSRF — השוואת מקור הבקשה כוללת גם פרוטוקול ולא רק host; תמיכה בפרוקסי TLS רק כשהוגדר TRUST_PROXY. נוספו בדיקות למניעת עקיפת same-host בין HTTP ל־HTTPS.~~
- ~~הקשחת ממשקי ניהול — כל נתיבי admin הקריטיים נבדקו מול הרשאות חסרות ושגויות; אין קריאה או שינוי ללא token תקין; נוספו בדיקות שמוודאות שאין שינוי נתונים.~~
- ~~תיקון אתחול טופס פרסום — הוסרו הפניות ל־listingForm לפני אתחול ה־const; נוספה בדיקת WebKit שמאתרת שגיאות JavaScript בזמן טעינה.~~
- ~~תיקון גלילה אופקית — מיון והסברים נשברים כראוי במסכים צרים; גלילה אופקית נחסמה בכל רוחב.~~
- ~~בדיקות דפדפן אוטומטיות — WebKit באמולציית iPhone 13, רוחב 320px, RTL, חיפוש, תצוגת מחשב והיעדר שגיאות JavaScript — עברו.~~
- ~~הכנת סביבת production — מדריך פריסה, בדיקת preflight לסודות, Node.js 22+, נתיבי אחסון מתמידים ו־HTTPS; בדיקות preflight עברו.~~
- ~~הקשחת פעולות bulk של פניות — מזהה לא תקין בכל מערך מזהים גורם לדחיית הבקשה כולה; אין שינוי חלקי בשיוך או בנתוני הפנייה. נוספו בדיקות HTTP.~~
- ~~הרחבת בדיקות בידוד משימות מלאי צוות — בעלים ומנהל רואים רק משימות העסק; שינוי/יצירה בעסק אחר נחסמים ללא כתיבה; משתמש מכירות אינו מורשה.~~
- ~~תיקון מדדי פניות למנהל עסק — רשימת המודעות המובילות מחושבת לפי מזהה העסק ולא לפי מזהה המשתמש המנהל; נוספה בדיקת HTTP.~~
- ~~מניעת פניות עצמיות למודעות עסקיות — בעל העסק וחברי הצוות אינם יכולים ליצור פנייה כקונים למודעות העסק שלהם; נבדק לבעלים, מנהל ומכירות.~~
- ~~אימות JSON בבקשות API — גוף JSON פגום או ערך שאינו אובייקט מוחזר כ־400 במקום שגיאת שרת 500; נוספו בדיקות HTTP לחמישה סוגי קלט לא תקינים ולווידוא שלא נוצרות הזמנות צוות.~~
- ~~בדיקות קבלה אוטומטיות לקונה ולמוכר — פרסום ואישור מודעה, חיפוש ופרטים, שמירה במועדפים, שליחת פנייה, תיבת מוכר, התראות, ניהול מלאי, השהיה וחידוש בכפוף לבדיקה מחדש.~~
- ~~הגבלת קצב דיווח על מודעות — עד חמישה דיווחים לחשבון בחלון של 15 דקות, בלי לחסום חשבונות אחרים.~~
- ~~מניעת דיווח עצמי על מודעות עסקיות — בעל העסק וחברי הצוות אינם יכולים לדווח על מודעות העסק שלהם; קונה חיצוני עדיין יכול לדווח.~~
- ~~מניעת הצטרפות בעל עסק לצוות של עסק אחר — חשבון עסקי אינו יכול לקבל הזמנת צוות לעסק אחר; ההזמנה נשארת לא ממומשת ולא נוצר שיוך חדש.~~
- ~~מניעת ניפוח צפיות במודעות עסקיות — ביקורי בעל העסק ומשתמשי הצוות אינם נספרים כצפיות חיצוניות.~~
- ~~בדיקות מוכנות מובייל סטטיות — viewport, RTL, breakpoint צר, safe-area, touch-action ו־reduced-motion.~~
- ~~הגבלת ניהול חבילה לחשבון בעל העסק — משתמשי צוות אינם יכולים לקרוא או לשלוח בקשות לשינוי חבילה.~~
- ~~צמצום חשיפת מידע ב־API צוות — משתמש מכירות מקבל רק פרטי חברות בסיסיים של עצמו, ללא מדדי עובדים או נתוני מכסה.~~
- ~~הגבלת קצב העלאת תמונות — 30 ניסיונות לכל עסק וכתובת IP בחלון של 15 דקות.~~
- ~~הקשחת מרוץ העלאת תמונות מול פרסום מודעה — סטטוס המודעה נבדק מחדש בתוך הטרנזקציה לאחר קבלת הקובץ.~~
- ~~הקשחת קלט לפעולות bulk של מודעות — בקשות עם מזהי מודעות לא תקינים נדחות בשלמותן.~~
- ~~בדיקת פרטיות פניות ושיוך פניות לצוות — בידוד בין עסקים, הגבלת מכירות לפניות משויכות, ודחיית פעולות bulk לא מורשות.~~
- ~~בדיקת בידוד בקשות bulk של מודעות — בקשה הכוללת מודעות משני עסקים נדחית בשלמותה ללא שינוי חלקי.~~
- ~~הקשחת בדיקת Origin נגד CSRF — בדיקת מקור הבקשה מתבצעת לפני כל פעולת שינוי.~~
- ~~בדיקות בידוד והרשאות להתראות — משתמש אחר או אנונימי אינו יכול לסמן התראה של חשבון אחר כנקראה.~~
- ~~בדיקות הרשאות ניהול צוות — היררכיית בעלים/מנהל/מכירות ובידוד פעולות בין עסקים.~~
- ~~מניעת המרת משתמש צוות לבעל עסק — הקצאת חבילה או אישור בקשת שדרוג אינם יכולים להפוך חבר צוות לבעל עסק כל עוד החברות בצוות קיימת; אין שינוי חלקי בחשבון או בבקשה.~~
- ~~אימות קלט ביצירת מועדפים — מזהה מודעה חסר, ריק, ארוך מדי או מטיפוס שגוי נדחה ב־400 לפני חיפוש המודעה; בדיקות HTTP מוודאות שלא נוצר מועדף.~~

## משימות פתוחות
1. **בדיקה פיזית ב־iPhone וב־Safari** — טפסים, תפריטים, העלאת תמונות, התחברות והתנהגות ברשת סלולרית.
2. **פריסה אמיתית ל־production** — בחירת ספק אחסון, דומיין, volume מתמיד והגדרת סודות production; לאחר מכן פריסה ובדיקות HTTPS.
3. **הפעלת גיבוי off-site אמיתי** — בחירת ספק S3-compatible, יצירת bucket ומפתחות מוגבלים, הגדרת versioning/lifecycle ותזמון; לבצע העלאה ושחזור אמיתיים.
4. **חיבור שירותים חיצוניים** — בחירת ספקי תשלומים ודוא״ל/SMS, חיבור webhook מאומת, התאמות וזיכויים ובדיקת מסירה.

## מצב מאומת אחרון
- GitHub Actions #364: **249 בדיקות עברו, 0 נכשלו, 0 דולגו**; כולל בדיקות העלאה ל־S3 מדומה, כשל העלאה ושמירת הגיבוי המקומי, Docker production smoke test ויצירת ZIP.
- WebKit workflow #119: **עבר** — בדיקות מובייל ומחשב הושלמו.
- גיבוי מאומת: [backup-364-853638a](https://github.com/Almogharari/automarket/releases/tag/backup-364-853638a), כולל ZIP ו־SHA-256.
- SHA-256: `2cab09cc54e0413685883cc24646a53b197baf64da2a81fb63e2eb88ab70b544`.
- גרסת האפליקציה: **v4.9.70**.

## מצב מאומת אחרון
- מסמכי התוכנית, הדוח וה־checkpoint סונכרנו יחד לאחר אימות #295 ו־WebKit #53.
- גרסה: **v4.9.69**.
- GitHub Actions #295: **229 בדיקות עברו, 0 נכשלו, 0 דולגו**; doctor: 5 הצלחות ואזהרה צפויה אחת עקב היעדר קובץ .env מקומי; בדיקת UI ו־continuity עברו.
- גיבוי #295 אומת: ZIP, SHA-256 ושחזור נקי. [Release](https://github.com/Almogharari/automarket/releases/tag/backup-295-1addccf).
- SHA-256: `9187f36fd9bca51d11809255dbb2a4264f219c80a519ed0c605b558244defb9f`.
- WebKit workflow #53: **עבר** — אמולציית iPhone 13, עברית RTL, רוחב 320px, חיפוש, תצוגת desktop וללא שגיאות JavaScript.
- מקור אמת: GitHub `Almogharari/automarket`, ענף `main`, תיקיית `workspace/`.

## v4.9.69 — Favorite API input validation (2026-12-23)
- POST /api/me/favorites rejects missing, null, non-string, blank and overlong listing IDs before database lookup.
- Added HTTP regression coverage for eight malformed input shapes, no-write behavior, missing listings and successful valid favorites.
- Validation: PASS — GitHub Actions #295, 229 tests passed, 0 failed, 0 skipped; doctor, UI and continuity checks passed.
- WebKit: PASS — workflow #53, iPhone 13 emulation, 320px, RTL, search and desktop layout.
- Backup: PASS — ZIP integrity, SHA-256 and clean restore. Release: https://github.com/Almogharari/automarket/releases/tag/backup-295-1addccf.
- SHA-256: `9187f36fd9bca51d11809255dbb2a4264f219c80a519ed0c605b558244defb9f`.

---

## v4.9.61 — photo upload publication-race hardening
- Revalidate listing ownership and deletion state inside the upload transaction after the request body is received.
- Use the current transactional status so concurrent publication cannot leave a newly uploaded photo unreviewed on a published listing.
- Added HTTP regression coverage for publication during photo upload.
- Validation: PASS — GitHub Actions #193, 213 tests passed, 0 failed, 0 skipped; doctor, UI and continuity checks passed.
- Backup: ZIP integrity, SHA-256 and clean restore verified. Release: https://github.com/Almogharari/automarket/releases/tag/backup-193-1218b2d.
- SHA-256: `b4862cd12c2f9e7fd953ae500ee0afef9390ef7ef347d83f7028b2b1fd4251a9`.

## v4.9.60 — strict bulk listing input validation
- Bulk price and status endpoints reject the whole request if any listing ID is malformed.
- Added HTTP regression coverage proving malformed mixed inputs cannot partially change price, price history or listing status.
- Validation: PASS — GitHub Actions #191, 212 tests passed, 0 failed, 0 skipped; doctor, UI and continuity checks passed.
- Backup: ZIP integrity, SHA-256 and clean restore verified. Release: https://github.com/Almogharari/automarket/releases/tag/backup-191-f9c8331.
- SHA-256: `34883c348982673a58e1035c026187e4dede8c273670ffad4f94182bf1416d50`.

## v4.9.59 — saved-search alert accuracy
- New-listing alerts now use the same Unicode/niqqud normalization and all-query-terms matching as public search, preventing alerts for listings that match only part of a multi-word query.
- Added an end-to-end regression proving Hebrew niqqud is normalized and partial-token matches do not trigger alerts.
- Validation: PASS — 206 tests, 0 failed, 0 skipped; continuity check, version alignment, preview/source identity and clean-restore backup passed. Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-155-b85951d.

## v4.9.58 — saved-search management
- Added owner-scoped PATCH support to update saved-search filters, rename a saved search and pause/resume its new-listing alerts.
- The account area exposes update-from-current-search, rename and alert controls; filter replacement requires confirmation.
- Validation rejects unknown fields, invalid ranges/enums, empty filter sets and non-boolean alert settings. Cross-account access returns not found; anonymous requests require login.
- Regression coverage expanded for owner updates, invalid filters, empty filters, invalid alert values, anonymous access and cross-account isolation.
- Validation: PASS — 206 tests, 0 failed, 0 skipped; doctor 5 passed / 1 expected missing-local-.env warning; UI and continuity checks passed.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-139-fabd943 (workspace ZIP, SHA-256, ZIP integrity and clean restore verified).

## v4.9.57 — one-step buyer saved searches
- The search toolbar's existing save button now saves the current supported filters through the authenticated saved-search API.
- The no-results panel now offers a direct save action and can direct signed-out buyers to login.
- The existing API validates names and filters and enforces a 20-saved-search limit per account.
- Regression coverage added for toolbar wiring, empty-results CTA and login handoff.
- Validation: PASS — 205 tests, 0 failed, 0 skipped; doctor 5 passed / 1 expected missing-local-.env warning; UI and continuity checks passed.
- Verified backup: https://github.com/Almogharari/automarket/releases/tag/backup-105-735e994 (ZIP, SHA-256, integrity and clean restore verified).

## v4.9.56 — Unicode-aware search normalization
- Search queries now normalize Unicode and remove Hebrew niqqud before token matching and relevance scoring.
- Preserves case-insensitive matching while improving Hebrew input tolerance.
- Added API regression tests for pointed Hebrew city names and case-insensitive Latin make names.
- Validation status: pending GitHub Actions.

## v4.9.55 — relevance-ranked search
- Added a "most relevant" search sort option in the results sorter and shareable search URLs.
- Ranking prioritizes exact and prefix matches in make/model, then city, then description; all query terms must still match and ties remain deterministic by newest listing.
- With no query, relevance sorting safely falls back to newest-first ordering.
- Added API regression coverage for relevance ordering and empty-query fallback.
- Validation status: pending GitHub Actions.



## v4.9.54 — duplicate price-reference card fix
- Removed an accidental duplicate rendering of the Ministry of Transport public price-reference card.
- Added regression assertions that the card and link each appear exactly once.
- Validation status: pending GitHub Actions.


## v4.9.54 — Government market-price reference
- Added a clearly labeled link from the vehicle-registry section to the Ministry of Transport's public "מחירון העם" service.
- Disclosed that the service is based on reported transactions and may be incomplete or unverified; AutoMarket does not claim an independent valuation.
- Added regression coverage; final validation pending GitHub Actions.
# AutoMarket project checkpoint — v4.9.53 (validated and backed up)

## Recovery source and boundary
- Canonical editable source: GitHub repository Almogharari/automarket, branch main, directory workspace/. ChatGPT Library copies are secondary only.
- Restored the complete v4.9.48 workspace from the repository preserved workspace ZIP.
- Recovered the v4.9.53 standalone preview from the Library and used its exact bytes for public/index.html and AutoMarket_v4_9_52_preview.html.
- Served UI and standalone preview are byte-identical.
- Backend/server source is the verified v4.9.48 baseline with release metadata synchronized to 4.9.53. This recovery does not claim unobserved backend changes from intermediate releases.

## v4.9.53 UI changes present in recovered preview
- Searchable make, model and city pickers are attached to the seller edit form, matching the listing form.
- Typed custom values remain supported by the searchable picker.
- Maximum year is set to current year + 1 for all year inputs.
- Regression assertions cover seller-edit picker wiring and the dynamic year cap.

## Product constraints
- Focused Israeli vehicle classifieds marketplace, not a CRM.
- Hebrew RTL, mobile-first, simple buyer and seller journeys.
- Package limits: private 5 listings/1 user; basic 15/2; advanced 30/5; premium 50/10.
- Buyer decides suitability; no buyer scoring. Seller declarations remain distinct from independently verified facts.

## Validation and limitations
- npm run validate: PASS — doctor 5 passed / 1 expected missing-local-.env warning; UI check passed (4 inline scripts, 194 unique IDs); continuity check passed; 194 tests passed, 0 failed, 0 skipped.
- Real browser rendering, iPhone Safari, production deployment and live third-party integrations remain unverified.


## v4.9.53 — price reduction discovery
- Public search adds sorting by significant current asking-price reductions.
- Listing cards show the previous and current asking price plus absolute and percentage reduction.
- Only the latest recorded price-history event is eligible; initial prices and increases are not presented as discounts.
- Regression coverage was added for the API ordering and UI disclosure. GitHub Actions validation passed: 199 tests, 0 failures. Versioned ZIP, SHA-256, ZIP integrity and clean-restore verification passed.


## Backup and recovery hardening — 2026-12-16
- Every push to main triggers the automatic validate-and-backup workflow; a daily scheduled backup at 03:17 UTC and manual workflow dispatch are also enabled.
- Successful run #35 validated commit `8ee2d65fd3cd0a9cde183199cda48db8e3e10850` and published release `backup-35-8ee2d65` with workspace ZIP and SHA-256 sidecar.
- The same run verified ZIP integrity, SHA-256 and clean-restore contents. GitHub Actions artifact is retained for 90 days as a secondary copy.
- A separate recovery branch `safety/checkpoint-4.9.53-after-smoke-fix` preserves the validated source commit.
- Branch protection on main is not enabled; current connector permissions do not expose the administrative operation. The automatic release backup remains active and is verified independently.


## v4.9.54 — Government market-price reference
- Added a clearly labeled link from the vehicle-registry area to the Ministry of Transport's public "מחירון העם" service.
- Explained that the service is based on reported transactions and may have incomplete or unverified data; AutoMarket does not fabricate or claim an independently verified valuation.
- Preserved the existing vehicle-registry lookup and privacy behavior.
- Validation result: pending GitHub Actions.

## Next development focus
- Continue with buyer/seller marketplace flow gaps discovered by inspecting existing UI and tests; do not rebuild completed inquiry status or reminder features.
- Keep seller tools intentionally simple. No CRM workflow, employee/task management or analytics expansion.
- Next useful browser batch: verify seller notification navigation from the actual inbox to the relevant inquiry, and validate account/privacy boundaries for inquiry follow-up.


## Verified continuity handoff — 2026-12-28 — v4.9.73
- Latest validated code commit: `259ab99c71499ab36d137f3a0f250eaa641b47ae`.
- Public listing search regression coverage now verifies that approved search results expose no seller phone, email, password or session-token fields while retaining the public seller-profile identity.
- GitHub Actions backup #450: **275 tests passed, 0 failed, 0 skipped**; doctor 5 passed with 1 expected warning because CI intentionally has no local `.env`; UI structural check passed (4 inline scripts, 198 unique IDs); production container health and persistent storage passed; ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #203: **PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px viewport, desktop layout and no uncaught page errors. This is emulation, not physical iPhone/Safari acceptance.
- Permanent backup: https://github.com/Almogharari/automarket/releases/tag/backup-450-259ab99
- Workspace ZIP SHA-256: `a852a64ddbbf61f4adf832d71f9ef7de9ab32c4d8c8c36bde342ea6e46402ec6`.
- The validated source and test are on `main`; no production deployment or paid provider was activated.


## Verified continuity handoff — 2026-12-29 — v4.9.73 numeric public-search validation
- Latest validated code commit: `294d13d79f6c44ca0aca1b5fc50b753a8617f49c`.
- Unified numeric search-filter validation now rejects malformed, negative, decimal and out-of-range values and inverted price/year/mileage ranges; valid explicit zero values are preserved.
- GitHub Actions backup workflow #465: completed successfully. Full `npm run validate`, backup creation and verification, ZIP integrity, SHA-256, clean restore and production container startup/health with persistent SQLite and uploads all completed successfully.
- Mobile WebKit workflow #218: **PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px viewport, desktop layout and no uncaught page errors. This is browser emulation, not physical iPhone/Safari testing.
- Permanent backup release: https://github.com/Almogharari/automarket/releases/tag/backup-466-294d13d
- Workspace ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,212,259 bytes; SHA-256 `9d1db058c1ad4ce58bb891da2b778739cc6e909db998f8e3e15a05295dc4fe23`.
- No production deployment or paid external provider was activated.


## Verified continuity handoff — 2026-12-29 — seller listing photo lifecycle
- Latest validated code commit: `e9d4dc6590d1ec404335e85fd2eda7d11f46ccbc`.
- Browser journey now creates two actual distinct uploaded photos on the published seller listing, then verifies moderation visibility, seller inventory rendering, photo reordering, selected-photo removal and reapproval through the real seller/admin UI and APIs.
- GitHub Actions backup run #475: **280 tests passed, 0 failed**; production container health, startup and persistent storage passed; permanent versioned workspace ZIP and SHA-256 sidecar published.
- Mobile WebKit workflow: **PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px narrow viewport, desktop layout and no uncaught page errors. This is emulation, not physical iPhone/Safari testing.
- Permanent backup: https://github.com/Almogharari/automarket/releases/tag/backup-475-e9d4dc6
- Workspace ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,216,630 bytes; SHA-256 `cc5e53e2d1e370ff1007740da451adc962e6956842b79d12afa63de02eeb6203`.
- No production deployment or paid external provider was activated.


## Verified continuity handoff — 2026-12-29 — inquiry notification navigation
- Verified code commit: `91a1328b5c8658417646fcd8f4843af16fdf14ab`.
- Fixed a real UI race: opening an inquiry notification now awaits the seller inbox's asynchronous render before locating, scrolling to, focusing and highlighting the exact inquiry card.
- Notifications now expose their exact ID in the DOM. Browser acceptance clicks the matching notification rather than the first notification with a similar title, then verifies that only its read state changes.
- GitHub Actions backup #479: **280 tests passed, 0 failed**; production container health, startup and persistent storage passed; permanent workspace ZIP and SHA-256 sidecar published.
- Mobile WebKit: **PASS** — exact inquiry notification navigation, focus/highlight, notification read-state isolation, plus iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari testing.
- Permanent backup: https://github.com/Almogharari/automarket/releases/tag/backup-479-91a1328
- Workspace ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,218,919 bytes; SHA-256 `1a8df61f9290ee4e8bc8b05815de6edca1c0bf9536792c049b459eec8d7e2711`.
- No production deployment or paid external provider was activated.


## Verified continuity handoff — 2026-12-29 — inquiry privacy boundaries
- Verified code commit: `884255d6ed9a48713645168d4bed8fa6c75ce6e8`.
- Added a second authenticated buyer to the real WebKit journey. Verified that this account cannot see the first buyer's sent-inquiry history, seller inbox, or seller notification; cannot delete the seller's notification; and cannot mutate the seller's inquiry.
- Verified the original seller still owns the notification and the inquiry remains closed after all foreign-account attempts.
- GitHub Actions backup #481: **280 tests passed, 0 failed**; production container health, startup and persistent storage passed; permanent workspace ZIP and SHA-256 sidecar published.
- Mobile WebKit: **PASS** — cross-account inquiry privacy journey plus exact notification navigation/focus, Hebrew RTL, 320px viewport, desktop layout and no uncaught page errors. Emulation is not physical iPhone/Safari testing.
- Permanent backup: https://github.com/Almogharari/automarket/releases/tag/backup-481-884255d
- Workspace ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,221,257 bytes; SHA-256 `200a78fd6b29c1e173c9308f580d9a6941e8bbc1518da735cd6dad8b5ef00647`.
- No production deployment or paid external provider was activated.


## Verified continuity handoff — 2026-12-29 — concurrent package quota enforcement
- Verified code commit: `cb19513bf62335e625489ba59b001e8f13f95ba3`.
- Expanded the concurrent listing-submission test from private sellers only to all four packages: private (5), business basic (15), advanced (30), and premium (50).
- For each package, two simultaneous submissions compete for the final slot; exactly one succeeds, one is rejected with `listing_quota_reached`, and the active listing count remains exactly at the package limit.
- GitHub Actions backup #483: **280 tests passed, 0 failed**; production container health, startup and persistent storage passed; permanent workspace ZIP and SHA-256 sidecar published.
- Mobile WebKit: **PASS** — full browser acceptance remains green, including inquiry notification navigation and cross-account privacy. Emulation is not physical iPhone/Safari testing.
- Permanent backup: https://github.com/Almogharari/automarket/releases/tag/backup-483-cb19513
- Workspace ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,222,500 bytes; SHA-256 `79e834390a6573c561ef4de6a6c6f1b1a0951ff60ac148ca88cf2ac583ca0491`.
- No production deployment or paid external provider was activated.


## Verified continuity handoff — 2026-12-29 — saved-search and price-alert isolation
- Verified code commit: `37352bb11ce111c1e19b10e18b29c525055c14d9`.
- Added HTTP regression coverage for saved-search account isolation: each account sees only its own saved searches; a foreign account cannot delete another user's search; the owner can delete it.
- Verified paused saved searches do not trigger new-listing alerts, and repeating moderation after publication cannot create a duplicate new-listing alert.
- Added price-drop notification coverage: a saved vehicle crossing the buyer's target price notifies only the favoriting buyer with price alerts enabled; muted and unrelated accounts receive no alert.
- GitHub Actions backup #485: **282 tests passed, 0 failed**. Doctor: 5 passed with 1 expected missing-local-`.env` warning; UI and continuity checks passed; production container startup, health and persistent storage passed.
- Mobile WebKit workflow #237: **PASS** — iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught page errors. This is emulation, not physical iPhone/Safari testing.
- Permanent backup: https://github.com/Almogharari/automarket/releases/tag/backup-485-37352bb
- Workspace ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,226,270 bytes; SHA-256 `44c90b42e57dc9e112f92eab355b9c9d7c625aaeff4f6df003f7290c856276d1`.
- No production deployment or paid external provider was activated.


## Verified continuity handoff — 2026-12-29 — saved-search and buyer price-target browser journey
- Verified browser-test commit: `19dfc003cab5a28bad82471bc7e98345356ca6b1`; latest validated follow-up commit: `65505a2e8cdb3b6aa44efb70e1b3934d05152021`; latest code/test commit: `19dfc003cab5a28bad82471bc7e98345356ca6b1`.
- Expanded the real WebKit buyer journey to save a search, pause and resume its alerts, rename it, apply it, update its filters and delete it.
- The same browser journey saves a live listing to favorites, sets a personal target price, and turns price-drop preferences off and back on through the notification center.
- A follow-up regression resets the temporary saved-search filters before the buyer inquiry flow and preserves the open/closed state of the secondary account navigation.
- GitHub Actions backup #494: **282 tests passed, 0 failed**; doctor 5 passed / 1 expected missing-local-`.env` warning; UI and continuity checks passed; production container startup, health and persistent storage passed.
- Mobile WebKit workflow #246: **PASS** — saved-search management, favorites and target-price browser journey, notification preference toggles, iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught page errors. This is emulation, not physical iPhone/Safari testing.
- Permanent backup: https://github.com/Almogharari/automarket/releases/tag/backup-494-19dfc00
- Workspace ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,230,853 bytes; SHA-256 `eb4abe6fc866a0a2a94c6811534cce75be9e00bcf056f73fbdd0868ae7806280`.
- No production deployment or paid external provider was activated.


## Verified continuity handoff — 2026-12-30 — buyer favorites account isolation
- Latest validated source commit: `f9da11a6e1557e3558af6081a5c7e642b93a976d`.
- Added HTTP security coverage for anonymous access, seller-tenant self-favoriting denial (owner/admin/sales), buyer-to-buyer favorite privacy, private note/status/target-price isolation, owner-only deletion and invalid target-price rejection without partial mutation.
- Added explicit rejection coverage for pending-review, paused and sold listings; only published listings may be favorited.
- GitHub Actions backup #520: **283 tests passed, 0 failed, 0 skipped**; doctor 5 passed / 1 expected missing-local-`.env` warning; UI and continuity checks passed; production container health and persistent storage passed; ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #52779351082: **PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px viewport, desktop layout and no uncaught page errors. Physical iPhone/Safari remains untested.
- Permanent backup: https://github.com/Almogharari/automarket/releases/tag/backup-520-f9da11a
- Workspace ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,253,507 bytes; SHA-256 `cb39319cf1a0acf6219e3704c31565a1353772d1ae1e4d31280880791b7deb4d`.
- No production deployment or paid external provider was activated.


## Verified continuity handoff — 2026-12-31 — saved-search apply request
- Latest validated code commit: `68f8e307fd799420387c11c4fa213d281c0af143`.
- Saved-search browser coverage now proves the visible Apply action triggers a real public listing search request with the stored Toyota and Haifa filters; the response is checked before confirming the search form and URL are restored.
- WebKit workflow #52916911415: **PASS**. Backup workflow #52916911346: **286 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 1 expected missing-local-`.env` warning; production container, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup #541: [backup-541-68f8e30](https://github.com/Almogharari/automarket/releases/tag/backup-541-68f8e30). ZIP size 5,269,339 bytes; SHA-256 `6191ae940389debc08cf4e53791f1df38ced33e6840a05d4d6c3d14e63a5e66b`.
- iPhone 13 is emulated, not a physical-device test. No production deployment or paid provider was activated.


## Verified continuity handoff — 2026-12-31 — seller edit visible action
- Latest validated code commit: `a8dc0874125befa09826e601dd7e4c40cfb0188d`.
- Browser acceptance now clicks the visible “עריכת מודעה” button from the seller listing card, rather than calling the internal editor function. Save, moderation re-review and public visibility lifecycle remain covered.
- WebKit #52918770632: **PASS**. Backup #52918770615: **286 passed, 0 failed, 0 skipped**; doctor 5 passed, 1 expected CI `.env` warning; production container, persistent storage, archive integrity, SHA-256 and clean restore passed.
- Permanent backup #543: [backup-543-a8dc087](https://github.com/Almogharari/automarket/releases/tag/backup-543-a8dc087). ZIP 5,271,191 bytes; SHA-256 `6200173f2635f9c74002772cf3b962f14e694b32a1fc8ebf2d62b2229951f46e`.
- iPhone 13 is emulated; physical iPhone/Safari remains untested. No production deployment or paid provider was activated.


## Verified continuity handoff — 2026-12-31 — saved-search visible controls and mobile filter state
- Latest validated workspace commit: `03a7d57e82a02db420a4fe54c2b9460ec14e798f`.
- Buyer browser coverage now creates a saved search through the visible Save control, handles the native naming prompt, verifies the persisted record, pauses and resumes alerts, renames the saved search, applies it and verifies the actual public listing response, updates its filters and deletes it through visible card controls.
- The mobile test now explicitly reopens the advanced filter panel after applying filters, and checks its visibility before using the Save control; after applying a saved search, it checks the panel state before updating filters.
- WebKit workflow #52944144252: **PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px narrow viewport, desktop layout and no uncaught page errors. Physical iPhone/Safari remains untested.
- Backup workflow #52944144310: **286 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 1 expected warning because CI has no local `.env`; UI and continuity checks passed; production container startup/health and persistent database/upload storage passed; ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup #551: [backup-551-03a7d57](https://github.com/Almogharari/automarket/releases/tag/backup-551-03a7d57). ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,273,026 bytes; SHA-256: `ddb40591521591d6069378319060442dd908a84082507dd50167a0b04373aebd`.
- App version remains v4.9.73. No production deployment or paid provider was activated.


## Development batch — 2026-12-31 — listing-report cancellation safety
- Fixed the report-reason prompt so Cancel or an empty response exits without sending a report; only an explicit option 1–6 is accepted. Invalid input is rejected before asking for optional details or sending a request.
- Replaced the report browser test's direct API submission with the actual visible listing-card report action. The WebKit journey verifies prompt cancellation sends no POST, then submits a valid report through the UI and resolves it in the admin queue.
- GitHub Actions validation and permanent backup are pending; the prior verified baseline remains commit 552bf33d846546e6509a4d42d0ef068c0dc90c45 / backup #552 until all workflows pass.

- Backup workflow #52958843004 exposed a pre-existing continuity gate: the standalone v4.9.73 preview was not byte-identical to the edited served HTML. The preview has now been synchronized with `workspace/public/index.html`; retry validation is pending.

- WebKit run #52958945380 exposed duplicate report controls in both the main results and recently viewed cards. The test now scopes the visible action to the main `#cars` results list; rerun pending.

- WebKit run #52959195221 showed the saved-search rename test's temporary `window.prompt` stub was still active during the report journey, so the report received the stubbed search name and correctly rejected it. The browser test now restores the native prompt before exercising report cancellation and submission.

- WebKit run #52959460350 confirmed the cancellation assertion but timed out on the valid submission because native prompt event handling in this runner did not complete the second interaction reliably. The test now keeps native prompt handling for the cancellation check, then uses a controlled prompt/alert stub for the valid visible-button submission and verifies the actual HTTP 201 response.

- WebKit run #52959794179 showed that deleting the prompt override also removes `window.prompt` in this WebKit environment. The cancellation test now deterministically simulates Cancel by making the prompt return `null`, then verifies no POST; the valid submission continues to use controlled prompt responses.


## Verified continuity handoff — 2026-12-31 — listing-report cancellation safety
- Latest validated source commit: `ef0bb852c3f3d81a8656ae0a09b3f4dbda676e71`.
- Fixed a real buyer-facing bug: Cancel or an empty response in the listing-report reason prompt no longer converts to reason 1 and submits an unintended report. Only explicit numeric options 1–6 are accepted; invalid input is rejected before submission.
- Browser acceptance now exercises the visible “דיווח על מודעה” action: Cancel is verified to produce no report POST; a valid reason then submits through the visible UI and the administrator resolves the resulting report.
- GitHub Actions mobile WebKit run #309: **PASS** — full buyer/seller journeys, report cancellation and submission, iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught JavaScript errors. Physical iPhone/Safari remains untested.
- GitHub Actions backup run #559: **286 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning because CI intentionally has no local `.env`; UI and continuity checks passed; production container startup/health, persistent database/upload storage, ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup #559: [backup-559-ef0bb85](https://github.com/Almogharari/automarket/releases/tag/backup-559-ef0bb85). Workspace ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,279,983 bytes; SHA-256: `a0f1df8afb6b23f124f93edec0003ba1aa80e02cbfa33309e4c11dc00c0d6f4b`.
- The standalone v4.9.73 preview was synchronized with the served HTML and the continuity identity check passed. App version remains v4.9.73. No production deployment or paid provider was activated.


## 2026-12-31 — Listing report authorization and duplicate protection — verified
- Added automated server security coverage for anonymous access, invalid reason, own-listing report rejection, unpublished listing rejection, accepted third-party published listing, message length cap, and duplicate report prevention with no extra database writes.
- GitHub Actions mobile WebKit run #53039149105: **PASS** — mobile iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught page errors.
- GitHub Actions backup run #53039149114: **287 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning because CI intentionally has no local `.env`; UI and continuity checks passed; production container startup/health, persistent database/upload storage, ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup #561: [backup-561-5b92b91](https://github.com/Almogharari/automarket/releases/tag/backup-561-5b92b91). Workspace ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,286,664 bytes; SHA-256: `c440f5808893b383cb00244904b164192743999e6a5bd387f897de96874faba5`.
- App version remains v4.9.73. No production deployment or paid provider was activated.
