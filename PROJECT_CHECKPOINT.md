## 2027-01-02 — chunked photo-upload size enforcement verified (backup #568)

- Added a streaming regression for authenticated photo uploads using chunked transfer encoding without a `Content-Length` header. Requests beyond the 5 MiB upload limit return HTTP 413 `body_too_large`; no image metadata row or partial upload file remains.
- GitHub Actions WebKit run **53298858513: PASS** — all steps passed; mobile and desktop WebKit checks passed, including iPhone 13 emulation, Hebrew RTL, 320px viewport and no uncaught browser errors. This is emulation, not physical iPhone/Safari testing.
- GitHub Actions backup run **53298858531: PASS** — **290 tests passed, 0 failed, 0 skipped**; doctor 5 passed with 1 expected missing-local-`.env` warning; UI and continuity checks passed; production container health and persistent storage passed; ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup: [backup-568-2bfb142](https://github.com/Almogharari/automarket/releases/tag/backup-568-2bfb142). ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,293,169 bytes; matching `.sha256` asset included.
- Code commit: `2bfb1428f331364aa58c59be09f317b0fea0418e`. App version remains v4.9.73; no public deployment or paid service activation.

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
- No production deployment, paid service or external provider was activated. Continue the prelaunch review without enabling paid services or deployment without explicit approval.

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
- Latest verified code commit: `b8031a29a54ffd672b6b11d7c42feaa0fc78a085`; application version v4.9.72.
- Real buyer report creation and admin resolution, plus seller Premium package request and admin approval, now pass in WebKit through authenticated browser sessions and the actual admin UI.
- GitHub Actions backup #425: **266 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected CI warning; production container, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #179 passed; iPhone 13 is emulated, not a physical-device test.
- Permanent backup: [backup-425-b8031a2](https://github.com/Almogharari/automarket/releases/tag/backup-425-b8031a2); ZIP SHA-256 `0dd7c6df761ecdd51bfd012c6be7ae0039951c0e8344987a1107d3e4e46b1f58`.
- Next: consolidated prelaunch acceptance. No paid services or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.72 admin report lifecycle
- Latest verified code commit: `84aef8a546d60cb306a53c800accb7f08e6398d7`; application version remains v4.9.72.
- Report administration now has server integration coverage for resolve and dismiss, invalid decisions, duplicate review rejection, and removal from the open queue. UI gives success/error feedback and refreshes after a successful action.
- GitHub Actions backup #423: **266 passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected CI warning; UI/source, continuity, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #177 passed; iPhone 13 is emulated, not a physical-device test.
- Permanent backup: [backup-423-84aef8a](https://github.com/Almogharari/automarket/releases/tag/backup-423-84aef8a); ZIP SHA-256 `e7490180a76fdbc91ac960fecba28616b1b3a41fbc9cbd13255509a2a8750a4b`.
- Next: browser-level report and plan-request review journeys, then consolidated prelaunch acceptance. No paid services or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.72 admin moderation browser acceptance
- Latest verified code commit: `f62c69727b6a4eb469259aa0dbe83bead84d541e`; application version remains v4.9.72.
- The WebKit browser journey now exercises the real admin panel: invalid key feedback, pending listing queue, UI approval and queue refresh, reports queue and business-plan request queue.
- GitHub Actions backup #419: **265 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected CI warning; UI/source, continuity, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #173 passed; iPhone 13 is emulated, not a physical-device test.
- Permanent backup: [backup-419-f62c697](https://github.com/Almogharari/automarket/releases/tag/backup-419-f62c697); ZIP SHA-256 `1f767b01f71bffb90499282af1a2eb4bfc540044d3bde86c3d0471d487239e75`.
- Next: real report resolution and plan-request approval/rejection through the admin browser UI, then consolidated prelaunch acceptance. No CRM expansion, paid services or public deployment.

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

## Latest verified handoff — 2026-12-27 — v4.9.72 seller team access boundaries
- Code commit: `e2396dc17bd8775ad43544951a3f54dd6da89e12`.
- Seller team roster and membership boundary regression: **261 tests passed, 0 failed, 0 skipped**.
- Mobile WebKit #160 passed (iPhone 13 emulation; not physical-device acceptance).
- Permanent backup: [backup-405-e2396dc](https://github.com/Almogharari/automarket/releases/tag/backup-405-e2396dc); ZIP SHA-256 `48bdb3413eff4ca54d41da8b656a20f5473e6ee914f99abd12a9282d27a98945`.
- Continue with remaining authorization audit, package/admin acceptance and launch readiness. No CRM expansion, paid services or public deployment.

## Latest verified handoff — 2026-12-27 — v4.9.72 privacy regression
- Code commit: `d14cf5707366d052e21ec83f93173e0d7238eb46`.
- Buyer inquiry history, seller cross-tenant mutation and notification account isolation regression: **260 tests passed, 0 failed, 0 skipped**.
- Mobile WebKit #159 passed (iPhone 13 emulation; not physical-device acceptance).
- Permanent backup: [backup-404-d14cf57](https://github.com/Almogharari/automarket/releases/tag/backup-404-d14cf57); ZIP SHA-256 `93914bd38d918ce3f7e56b628a619193b78a48305a1cb2bc3d4ef328a108e95b`.
- Continue with the remaining privacy/authorization audit, then package/admin acceptance and launch readiness. No CRM expansion, paid services or public deployment.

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

## Current continuation
- Source of truth: `Almogharari/automarket` → `main/workspace/`.
- Current verified backup: [backup-396-bb9057c](https://github.com/Almogharari/automarket/releases/tag/backup-396-bb9057c).
- Seller inquiry follow-up (status + reminder + closure) is complete and browser-tested. Continue without rebuilding it.
- Preserve the simple classifieds product; do not add CRM-style seller workflows.

## Verified continuity handoff — 2026-12-27 — v4.9.72 buyer-to-seller contact journey
- Latest code commit: `6ef83422ea53b46965355972a39533679fa543f7`.
- GitHub Actions backup #391: **259 tests passed, 0 failed, 0 skipped**; doctor reported 5 passed, 0 failed and 1 expected warning because CI has no local `.env`; UI/source and continuity checks passed with 18 handoff artifacts; production container health and persistent storage passed; ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #146: **PASS** — browser journey registers a seller, submits a listing and retries a simulated photo-upload failure; admin approval makes it searchable; a separate buyer registers, searches, opens the listing contact form, sees short-message validation, submits an inquiry, and verifies buyer sent-history, seller inbox and seller notification. Existing accessibility, Hebrew RTL, 320px mobile and desktop checks passed. iPhone 13 is emulated, not a physical-device test.
- Permanent backup: [backup-391-6ef8342](https://github.com/Almogharari/automarket/releases/tag/backup-391-6ef8342); workspace ZIP `AutoMarket_v4_9_72_workspace.zip` (4,916,059 bytes) and SHA-256 sidecar.
- App version remains v4.9.72. No paid services or public deployment.

## מקור אמת והמשך עבודה
- מקור הקוד המחייב: `Almogharari/automarket`, ענף `main`, תיקיית `workspace/`.
- מסמך התוכנית, הדוח וה־checkpoint המלאים נמצאים ב־`workspace/PROJECT_CHECKPOINT.md`, `workspace/TEST_REPORT.md` וב־`workspace/CHANGELOG.md`.
- הגיבוי המאומת האחרון: [backup-391-6ef8342](https://github.com/Almogharari/automarket/releases/tag/backup-391-6ef8342).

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
- New end-to-end coverage: seller creates listing → uploads photo → pending listing/photo remain private → admin approves → listing and photo become public → seller receives publication notification.
- App version remains v4.9.72. No paid services or public deployment.

## Verified continuity handoff — 2026-12-27 — v4.9.72
- Latest validated source commit: `b2bb68df96134254ae4dc5072e0834cde67107d2`.
- GitHub Actions backup #381: **257 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning because no local `.env` file is present; continuity check passed with 18 handoff artifacts; production container startup/health, persistent SQLite/uploads, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #135: **PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px narrow viewport, desktop layout and no uncaught page errors.
- Permanent backup: [backup-381-b2bb68d](https://github.com/Almogharari/automarket/releases/tag/backup-381-b2bb68d); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,896,693 bytes).
- ZIP SHA-256: `949e9ca0f969173f05d320b4aedb5ab0492999cba9edd6bf0c41c8a8ddd0f4ab`.
- Seller receives an in-app notification when a listing is approved and published. Review notices route to edit/resubmit for corrections, create a corrected listing after rejection, or view the listing after approval; actions mark the notification read.
- No paid infrastructure or public deployment.

## Current development batch — v4.9.72 — 2026-12-27
- Seller receives an in-app notice when a listing is approved and published.
- Review notifications provide direct actions for corrections, rejection, and approval; actions mark as read and route into the seller workflow.
- Regression coverage added. Validation and backup pending GitHub Actions; last verified baseline remains v4.9.71 / backup #376.

## Verified continuity handoff — 2026-12-27 — v4.9.71
- Latest validated source commit: `30980f7f5e2f801ce5399c1e870ef1149d46d558`.
- GitHub Actions backup #376: **256 tests passed, 0 failed, 0 skipped**; doctor 5 passed with one expected missing-local-.env warning; production container health, persistent SQLite/uploads, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #130: **PASS** — iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught JavaScript errors.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-376-30980f7
- ZIP SHA-256: `5703b66ea3cfbe62ae233c57a95f04e5d6b7e8dfa52d772dfec9108ae7c0d7ec`.
- Seller publishing cards provide next steps for every relevant inventory/review state. Four new regression tests passed.

## Current development batch — 2026-12-27 — v4.9.71
- Seller inventory status guidance added for published, pending review, needs changes, rejected, paused and sold listings.
- Correction action links directly to editing; rejected listings direct sellers to create a corrected new listing; pending review explains no action is needed.
- Regression validation and backup are pending GitHub Actions. Previous verified baseline remains v4.9.70 / backup #370 until this batch passes.

# AutoMarket — Project Checkpoint

Last verified: 2026-12-27
Repository: Almogharari/automarket
Branch: main
Canonical editable source: workspace/
Application version: v4.9.70
Latest validated application commit: 59c917868fdf53a9cc906405cf6282d4d35b7aa0

## Current verified state
- Seller inventory bulk actions are status-aware: price changes and pausing require all selected listings to be published; resubmission requires all selected listings to be paused; marking sold accepts published/paused listings only.
- The select-visible checkbox now reflects checked, partially checked and empty states. Filtering/searching resets selection and recalculates action availability.
- Regression tests cover action eligibility and filter-reset behavior.
- GitHub Actions backup #370: SUCCESS; **252 tests passed, 0 failed, 0 skipped**.
- Production container startup, health check, persistent database/uploads, clean restore, ZIP integrity, SHA-256 and source/preview identity passed.
- Mobile WebKit #125: SUCCESS; iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught page errors passed.
- Latest verified code backup: https://github.com/Almogharari/automarket/releases/tag/backup-370-59c9178
- ZIP: AutoMarket_v4_9_70_workspace.zip (4,462,806 bytes).
- ZIP SHA-256: `ed8eaa1d8fd2fc61357d0a05cbb657f5f2bf7adb1dbddaf3ae619a7faf02a337`.
- Served HTML and standalone preview are byte-identical.
- No paid infrastructure was provisioned and no public deployment was performed.

## Cost decision
Continue development, validation and source backups through GitHub Actions without paid services. Do not provision hosting, object storage, domains, paid accounts or public deployment without explicit approval. GitHub Releases preserve source, not future live customer records/photos.

## Remaining before launch
1. Physical iPhone/Safari acceptance: forms, menus, photo upload, sign-in and cellular behavior.
2. Select hosting/domain, durable storage and production secrets; public HTTPS deployment only after explicit approval.
3. If approved, configure encrypted off-site customer-data backup, retention, schedule and real remote restore.
4. Connect and validate payment, email and SMS providers, including webhooks, reconciliation, refunds and delivery.

## Continuity rules
- At every new chat, verify live main, latest Actions jobs/steps, latest release assets and this checkpoint.
- Continue from workspace/; never rebuild completed features or request manual ZIP uploads.
- Run validation in GitHub Actions with Node.js 22+; the user's Windows machine does not have npm.
- After each meaningful batch, add regression tests, update handoff docs, wait for every workflow and verify ZIP + SHA-256.
- Chat length limits cannot be disabled; durable GitHub state and release backups make the project recoverable.


## Verified continuity handoff — 2026-12-28 — v4.9.73
- Latest validated code commit: `259ab99c71499ab36d137f3a0f250eaa641b47ae`.
- Public listing search regression coverage now verifies that approved search results expose no seller phone, email, password or session-token fields while retaining the public seller-profile identity.
- GitHub Actions backup #450: **275 tests passed, 0 failed, 0 skipped**; doctor 5 passed with 1 expected warning because CI intentionally has no local `.env`; UI structural check passed (4 inline scripts, 198 unique IDs); production container health and persistent storage passed; ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #203: **PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px viewport, desktop layout and no uncaught page errors. This is emulation, not physical iPhone/Safari acceptance.
- Permanent backup: https://github.com/Almogharari/automarket/releases/tag/backup-450-259ab99
- Workspace ZIP SHA-256: `a852a64ddbbf61f4adf832d71f9ef7de9ab32c4d8c8c36bde342ea6e46402ec6`.
- The validated source and test are on `main`; no production deployment or paid provider was activated.


## Verified continuity handoff — 2026-12-30 — buyer favorites account isolation
- Latest validated source commit: `f9da11a6e1557e3558af6081a5c7e642b93a976d`.
- Added buyer-favorites security coverage: anonymous access is denied; seller owner, business admin and sales member cannot favorite their own tenant listing; two buyers' private notes, status and target price remain isolated; one buyer cannot delete another buyer's favorite; invalid target prices do not mutate stored data.
- Extended coverage to reject favorites for listings in pending-review, paused and sold states.
- GitHub Actions backup #520: **283 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 1 expected warning because CI intentionally has no local `.env`; UI structural and continuity checks passed; production container health and persistent storage passed; ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit run #52779351082: **PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px viewport, desktop layout and no uncaught page errors. This is emulation, not physical iPhone/Safari acceptance.
- Permanent backup: https://github.com/Almogharari/automarket/releases/tag/backup-520-f9da11a
- Workspace ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,253,507 bytes; SHA-256 `cb39319cf1a0acf6219e3704c31565a1353772d1ae1e4d31280880791b7deb4d`.
- App version remains v4.9.73. No production deployment or paid provider was activated.


## Verified continuity handoff — 2026-12-31 — saved-search application journey
- Latest validated code commit: `68f8e307fd799420387c11c4fa213d281c0af143`.
- Browser test now applies a saved search through its visible card control, waits for the actual public `/api/listings` request, and verifies HTTP 200 plus a valid results array before checking that the saved Toyota/Haifa filters are restored.
- GitHub Actions WebKit run #52916911415: **PASS**. Buyer/seller UI journeys, saved-search controls, notification deep links, favorite removal, accessibility, Hebrew RTL, 320px and desktop checks passed. iPhone 13 is emulated; physical iPhone/Safari remains untested.
- GitHub Actions backup run #52916911346: **286 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 1 expected warning because CI has no local `.env`; UI/continuity checks, production container startup/health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup: [backup-541-68f8e30](https://github.com/Almogharari/automarket/releases/tag/backup-541-68f8e30). ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,269,339 bytes; SHA-256: `6191ae940389debc08cf4e53791f1df38ced33e6840a05d4d6c3d14e63a5e66b`.
- App version remains v4.9.73. No paid services or public deployment.


## Verified continuity handoff — 2026-12-31 — seller listing editor visible action
- Latest validated code commit: `a8dc0874125befa09826e601dd7e4c40cfb0188d`.
- Seller listing edit browser journey now clicks the actual visible “עריכת מודעה” button on the seller's listing card instead of invoking the internal `editMyListing()` function directly. The flow continues through save, moderation re-review and public visibility checks.
- WebKit workflow #52918770632: **PASS** — full mobile/desktop browser journey, including iPhone 13 emulation, Hebrew RTL, 320px viewport and no uncaught page errors. Physical iPhone/Safari remains untested.
- Backup workflow #52918770615: **286 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 1 expected warning because CI has no local `.env`; UI and continuity checks, production container startup/health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup #543: [backup-543-a8dc087](https://github.com/Almogharari/automarket/releases/tag/backup-543-a8dc087). ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,271,191 bytes; SHA-256 `6200173f2635f9c74002772cf3b962f14e694b32a1fc8ebf2d62b2229951f46e`.
- App version remains v4.9.73. No production deployment or paid provider was activated.


## Verified continuity handoff — 2026-12-31 — saved-search visible controls and mobile filter state
- Latest validated workspace commit: `03a7d57e82a02db420a4fe54c2b9460ec14e798f`.
- Buyer browser coverage now creates a saved search through the visible Save control, handles the native naming prompt, verifies the persisted record, pauses and resumes alerts, renames the saved search, applies it and verifies the actual public listing response, updates its filters and deletes it through visible card controls.
- The mobile test now explicitly reopens the advanced filter panel after applying filters, and checks its visibility before using the Save control; after applying a saved search, it checks the panel state before updating filters.
- WebKit workflow #52944144252: **PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px narrow viewport, desktop layout and no uncaught page errors. Physical iPhone/Safari remains untested.
- Backup workflow #52944144310: **286 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 1 expected warning because CI has no local `.env`; UI and continuity checks passed; production container startup/health and persistent database/upload storage passed; ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup #551: [backup-551-03a7d57](https://github.com/Almogharari/automarket/releases/tag/backup-551-03a7d57). ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,273,026 bytes; SHA-256: `ddb40591521591d6069378319060442dd908a84082507dd50167a0b04373aebd`.
- App version remains v4.9.73. No production deployment or paid provider was activated.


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
