## 2027-01-02 — chunked photo upload streaming limit

- Added and passed a regression proving that a chunked photo upload without a `Content-Length` header is stopped at the 5 MiB streaming limit.
- Expected and verified response: HTTP 413 `body_too_large`.
- Verified cleanup: no `listing_images` row and no partial file remains in the upload directory.
- Backup workflow **53298858531: PASS** — **290 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 1 expected warning (CI has no local `.env`); UI check, continuity check, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- WebKit workflow **53298858513: PASS** — all steps passed; mobile/desktop browser checks passed.
- Permanent backup: [backup-568-2bfb142](https://github.com/Almogharari/automarket/releases/tag/backup-568-2bfb142).

## 2026-12-30 — buyer favorites removal UI journey (verified)

- Test commit: `2c75764ff43097ad014f6e2f2b07d6ed205f8cab`.
- Added WebKit coverage for removing a saved listing through the favorites UI; verifies successful DELETE, card disappearance, API absence and persistence after reload.
- WebKit workflow **52844674240: PASS** — complete mobile/desktop browser suite, listing lifecycle notifications, Hebrew RTL, 320px viewport and no uncaught frontend errors. iPhone 13 emulation only, not physical device testing.
- Backup workflow **52844674422: PASS** — 286 tests passed, 0 failed, 0 skipped; doctor 5 passed, 1 expected missing-local-`.env` warning; production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup [backup-535-2c75764](https://github.com/Almogharari/automarket/releases/tag/backup-535-2c75764); ZIP SHA-256 `fa2f7dc24317215f7b12aeb5ef787baa1404cc9d119da9e0f7fa1f2d5f2d47ae`.
- App version remains v4.9.73.

## 2026-12-30 — inspection-center buyer UI journey (verified)

- Latest test commit: `efcd50ef5d4c5d346a1f481d727cfc954760e583`.
- Added WebKit acceptance for the buyer-facing inspection finder: open listing detail, submit selected locality/radius, render the returned inspection center and distance, validate navigation URL, and display OpenStreetMap attribution and completeness notice.
- Corrected the pre-existing buyer inquiry browser selectors to scope duplicate listing IDs to the primary listings region after the detail dialog has been opened.
- Backup workflow **52842316585: PASS** — 286 tests passed, 0 failed, 0 skipped; doctor 5 passed, 0 failed, 1 expected missing-local-`.env` warning; production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- WebKit workflow **52842316631: PASS** — buyer inspection finder plus iPhone 13 emulation, Hebrew RTL, search, 320px viewport, desktop layout and no uncaught page errors. Not a physical iPhone/Safari test.
- Permanent backup: [backup-532-efcd50e](https://github.com/Almogharari/automarket/releases/tag/backup-532-efcd50e).
- ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,264,350 bytes; SHA-256 `82e0b63754578ee5cb4227df2550f421c385c228e52895b5249449549ea2e071`.
- App version remains v4.9.73.

## 2026-12-30 — inspection-center result radius and coordinate validation (verified)

- Application commit: `e2c8de2d47a349d00311c6fd7eb1c1e4d1b938ed`.
- Inspection-center results now reject invalid coordinate ranges and are filtered to the requested radius even if the upstream provider returns an out-of-range item.
- Regression tests cover null coordinates, coordinates outside legal latitude/longitude ranges, and a result geographically outside the requested radius.
- Backup workflow **52841053963: PASS** — 286 tests passed, 0 failed, 0 skipped; doctor 5 passed, 0 failed, 1 expected missing-local-`.env` warning; production container startup/health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- WebKit workflow **52841054047: PASS** — iPhone 13 emulation, Hebrew RTL, search, 320px viewport, desktop layout and no uncaught page errors. Not a physical iPhone/Safari test.
- Permanent backup: [backup-528-e2c8de2](https://github.com/Almogharari/automarket/releases/tag/backup-528-e2c8de2).
- ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,260,926 bytes; SHA-256 `7807884daad05cd2da2685019a32a3d4e26696a6d1a3fbbd6efda2a5eb275508`.
- App version remains v4.9.73.

## 2026-12-30 — verified documentation handoff and backup #521

- Documentation-only commit: `1eb5ea4f8000b5db134e34a0d97d248b6a750249`.
- Backup workflow **52797202845: PASS** — 283 tests passed, 0 failed, 0 skipped; doctor 5 passed, 0 failed, 1 expected missing-local-`.env` warning; production container startup/health and persistent storage passed; ZIP integrity, SHA-256 and clean restore passed.
- WebKit workflow **52797202901: PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px viewport, desktop layout and no uncaught page errors. Not a physical iPhone/Safari test.
- Permanent backup: [backup-521-1eb5ea4](https://github.com/Almogharari/automarket/releases/tag/backup-521-1eb5ea4).
- ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,255,026 bytes; SHA-256 `4c3c5a3fd72c7a1f4e578aab1a5d858b82e7354baf5553407bff87a7914da6fd`.
- App version remains v4.9.73. No application code changed in this documentation-only handoff.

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

## 2026-12-28 — seller profile input validation and business account type
- Hardened seller website URL validation to accept only valid HTTPS URLs with a hostname and no embedded credentials; invalid requests do not create or partially update profiles.
- Fixed authenticated account loading to include seller type so business profiles correctly enforce a required operating city. Added integration tests for URL validation, no partial writes, required city, and existing-profile preservation after rejection.
- GitHub Actions backup #456: **279 passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected missing-`.env` warning; production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #209: **PASS** — iPhone 13 emulation, Hebrew RTL, search, 320px viewport, desktop layout and no uncaught page errors. This is emulation, not physical-device Safari.
- Permanent release: [backup-456-e06e96f](https://github.com/Almogharari/automarket/releases/tag/backup-456-e06e96f). ZIP SHA-256: `a335e682df5bbe0f789543b0a0f8266df7fc26a84fb429901b1bb28ae5909fb4`.
- Code commit: `e06e96f6388a6a8e95938477756142c4391b95b1`.

## 2026-12-28 — buyer inquiry publication-state boundary (verified)
- Added HTTP integration coverage proving pending-review, needs-changes, paused, sold and deleted listings cannot receive buyer inquiries and blocked attempts are not persisted; a published listing accepts the request.
- GitHub Actions backup #449: **275 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning because CI has no local `.env`; production container startup/health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #202: **PASS** — iPhone 13 emulation, Hebrew RTL, search, 320px viewport, desktop layout and no uncaught page errors. This is emulation, not physical iPhone/Safari testing.
- Permanent backup: [backup-449-3d5a714](https://github.com/Almogharari/automarket/releases/tag/backup-449-3d5a714). ZIP SHA-256: `fa115dfd06c291b7e6a3ae88ba8ef642e4ebef67482f169e511a6f93d4c48e6f`.

## 2026-12-28 — public listing detail approval boundaries (verified)
- Added HTTP integration coverage proving pending listings are inaccessible through public detail even to their seller; admin approval makes the detail public; seller declarations remain explicitly unverified; seller phone is not exposed; owner state is correct; paused and deleted listings are not publicly accessible.
- GitHub Actions backup #447: **274 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning because CI has no local `.env`; production container startup/health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #200: **PASS** — iPhone 13 emulation, Hebrew RTL, search, 320px viewport, desktop layout and no uncaught page errors. This is emulation, not physical iPhone/Safari testing.
- Permanent backup: [backup-447-2c545d8](https://github.com/Almogharari/automarket/releases/tag/backup-447-2c545d8). ZIP SHA-256: `00a406aac72318e3886f7f2595aaa54f53e923e5b06367bebdbc1f9b26426b11`.
- Code commit: `2c545d87ed238a3cffbca49f59d4fca357260a86`.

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

## 2026-12-28 — session revocation tenant boundary
- Extended logout-all integration coverage to verify it revokes all active sessions for the authenticated account but does not revoke a separate user's active session.
- Buyer private-data isolation coverage from backup #432 remains passing.
- GitHub Actions #433: **268 passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected missing-`.env` warning; UI/source, continuity, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #187: PASS (iPhone 13 emulation; not physical-device Safari).
- Permanent release: [backup-433-f40960e](https://github.com/Almogharari/automarket/releases/tag/backup-433-f40960e). ZIP SHA-256: `4bd806faa64a706adb74d90bfde93adde30d219db8155b47eb55f2ad6c433567`.

## 2026-12-28 — buyer private-data account isolation
- Added a multi-account HTTP regression for saved searches, favorites/private buyer tracking and notifications.
- Verified another buyer cannot read or update/delete another account's saved search, cannot read or update/delete another account's favorite, and cannot mark or delete another account's notification. The original owner's data remains intact.
- GitHub Actions #432: **268 passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected missing-`.env` warning; UI/source, continuity, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #186: PASS (iPhone 13 emulation; not physical-device Safari).
- Permanent release: [backup-432-d8e934d](https://github.com/Almogharari/automarket/releases/tag/backup-432-d8e934d). ZIP SHA-256: `bc793a3d01190903415c4dd52b04c416bcb1e6c4470a7eb691f63c331a676fa1`.

## 2026-12-27 — concurrent duplicate business invitations
- Rechecked pending invitations inside the serialized SQLite write transaction, closing a race where simultaneous requests for the same email could create duplicate invitations and consume multiple seats.
- Added an HTTP concurrency regression: exactly one request returns 201, the duplicate returns 409, only one pending invite exists, and one seat is reserved.
- GitHub Actions #431: **267 passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected missing-`.env` warning; UI/source, continuity, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #185: PASS (iPhone 13 emulation; not physical-device Safari).
- Permanent backup: [backup-431-db5e3ba](https://github.com/Almogharari/automarket/releases/tag/backup-431-db5e3ba). ZIP SHA-256: `ca543cafa31c497dddd7d21f91919ba67a83915b9829ce83d2922a168bbd87f9`.

## 2026-12-27 — admin browser lifecycle end-to-end
- Extended the WebKit browser journey to create a report from an authenticated buyer session, resolve it through the admin UI, assert success feedback and queue refresh, and verify it is absent from the open queue.
- Extended the same journey to submit a Premium package request from the seller session, approve it through the admin UI, assert success feedback and queue refresh, and verify the seller receives 50 listing slots and 10 user seats.
- GitHub Actions backup #425: **266 passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected CI warning; UI/source, continuity, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #179: PASS. This uses iPhone 13 emulation, not physical iPhone/Safari.
- Permanent release: [backup-425-b8031a2](https://github.com/Almogharari/automarket/releases/tag/backup-425-b8031a2). ZIP SHA-256: `0dd7c6df761ecdd51bfd012c6be7ae0039951c0e8344987a1107d3e4e46b1f58`.

## 2026-12-27 — admin report lifecycle
- Added integration coverage for report resolution and dismissal, invalid decisions, duplicate review prevention and removal from the pending queue.
- Improved admin report action feedback; successful actions show a confirmation and refresh the queue, while failures show an error.
- Validation: 266 passed, 0 failed, 0 skipped; Mobile WebKit #177 passed; backup #423 and clean restore verified.
- Permanent release: [backup-423-84aef8a](https://github.com/Almogharari/automarket/releases/tag/backup-423-84aef8a). ZIP SHA-256: `e7490180a76fdbc91ac960fecba28616b1b3a41fbc9cbd13255509a2a8750a4b`.

## 2026-12-27 — admin moderation browser acceptance
- Extended the real WebKit browser journey to open the admin panel, verify invalid-key feedback, load pending listings, approve a seller listing through the UI and verify queue refresh/public availability; also load reports and business-plan request queues.
- GitHub Actions backup #419: **265 passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected CI warning; production container, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #173: PASS. Not a physical iPhone/Safari test.
- Permanent release: [backup-419-f62c697](https://github.com/Almogharari/automarket/releases/tag/backup-419-f62c697). ZIP SHA-256: `1f767b01f71bffb90499282af1a2eb4bfc540044d3bde86c3d0471d487239e75`.

## 2026-12-27 — seller package downgrade and retained access
- Added integration coverage proving a downgrade does not delete or hide existing published listings, remove existing team members, or discard pending invitations.
- Verified that an owner over the reduced listing quota cannot publish additional listings; new team invitations are blocked when existing members/invitations exceed the reduced seat quota; pending invitations remain reserved and cannot be accepted until capacity is restored or the owner revokes an invitation.
- GitHub Actions backup #417: **265 passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected CI warning; UI/source, continuity, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #171: PASS — iPhone 13 emulation, Hebrew RTL, search, 320px narrow viewport, desktop layout and no uncaught page errors. Not a physical iPhone/Safari test.
- Permanent release: [backup-417-a64fc7a](https://github.com/Almogharari/automarket/releases/tag/backup-417-a64fc7a). ZIP SHA-256: `64527b60c9ec51d430189edcc0cad16db3abeea3a01056c1b081ac40c4617d63`.

## 2026-12-27 — Admin seller-package review lifecycle
- Added integration coverage for admin package-request queue and review: pending-only queue, invalid decision rejection, atomic approval, correct Premium quota (50 listings / 10 seats), rejection preserving current package, admin note persistence, duplicate review denial and unknown request handling.
- Existing admin authorization coverage continues to verify missing/invalid credentials cannot read or mutate administrative routes; team-member promotion guard remains covered.
- GitHub Actions backup #415: **264 passed, 0 failed, 0 skipped**. Doctor 5 passed, 0 failed, 1 expected CI warning; UI/source, continuity, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #169: PASS — iPhone 13 emulation, Hebrew RTL, search, 320px narrow viewport, desktop layout and no uncaught page errors. Not a physical iPhone/Safari test.
- Permanent release: [backup-415-a93ea37](https://github.com/Almogharari/automarket/releases/tag/backup-415-a93ea37). ZIP SHA-256: `49d8e885394a84e8c9b4c94bca5aefb7c5874646da8633f8ddbf4e362715287c`.

## 2026-12-27 — business package seat lifecycle and listing quota verification
- Added integration coverage for the full business seat lifecycle: invitations reserve capacity, accepting converts the reservation into an active membership without double-counting, a full package rejects another invitation, accepted invitations cannot be revoked as pending, and removing a member releases a seat.
- Verified server-side seat limits: Basic 2, Advanced 5, Premium 10 (owner included); private sellers cannot invite team members.
- Verified server-side listing limits: private 5, Basic 15, Advanced 30, Premium 50 active/pending listings; non-active statuses do not count and deleting an active listing releases capacity.
- GitHub Actions backup #411: **263 passed, 0 failed, 0 skipped**. Doctor 5 passed, 0 failed, 1 expected CI warning; UI/source, continuity, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #166: PASS — iPhone 13 emulation, Hebrew RTL, search, 320px narrow viewport, desktop layout and no uncaught page errors. Not a physical iPhone/Safari test.
- Permanent release: [backup-411-bd5b17f](https://github.com/Almogharari/automarket/releases/tag/backup-411-bd5b17f). ZIP SHA-256: `266821aa92c2e592cf07335769b393b565ef0872129b410e9c13b5b815272fec`.

## 2026-12-27 — seller team tenant and membership boundary audit
- Added HTTP integration coverage for sales roster visibility, invitation privacy, cross-tenant invite revocation, cross-tenant member removal, self-removal protection and same-tenant admin member removal.
- GitHub Actions backup #405: **261 passed, 0 failed, 0 skipped**; doctor, UI/source checks, continuity, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #160: PASS — iPhone 13 emulation, Hebrew RTL, search input, 320px narrow viewport, desktop layout and no uncaught page errors. Not a physical iPhone/Safari test.
- Permanent release: [backup-405-e2396dc](https://github.com/Almogharari/automarket/releases/tag/backup-405-e2396dc). ZIP SHA-256: `48bdb3413eff4ca54d41da8b656a20f5473e6ee914f99abd12a9282d27a98945`.

## 2026-12-27 — buyer/seller inquiry and notification privacy
- Added HTTP regression coverage for buyer sent-inquiry account isolation, anonymous access denial, seller cross-tenant inquiry mutation denial, notification-feed account scoping, and foreign notification mark-read denial.
- GitHub Actions backup #404: `npm run validate` PASS — **260 passed, 0 failed, 0 skipped**; doctor, UI/source checks, continuity, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #159: PASS — iPhone 13 emulation, Hebrew RTL, search input, 320px narrow viewport, desktop layout and no uncaught page errors. Not a physical iPhone/Safari test.
- Permanent release: [backup-404-d14cf57](https://github.com/Almogharari/automarket/releases/tag/backup-404-d14cf57). ZIP SHA-256: `93914bd38d918ce3f7e56b628a619193b78a48305a1cb2bc3d4ef328a108e95b`.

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

## 2026-12-27 — Seller inquiry follow-up UI — VERIFIED
- Seller inbox exposes direct contact links, status selector (new/contacted/closed), and optional follow-up date. It deliberately omits private-note editors, buyer-update editors, contact logging and activity timelines to preserve the simple classifieds workflow.
- Mobile WebKit #151 passed end-to-end seller listing publication and buyer inquiry journey, seller status/reminder update, and inquiry closure.
- Backup #396: 259 passed, 0 failed, 0 skipped; production smoke, persistent storage, ZIP/SHA-256 and clean restore passed.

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

## 2026-12-27 — v4.9.72 seller publishing browser journey — VERIFIED
- GitHub Actions backup #388: **259 tests passed, 0 failed**; doctor, UI/source, continuity, production container and clean restore checks passed.
- Mobile WebKit #143: PASS — full seller UI journey covers account registration, required-field wizard validation, three-step progression, photo selection/preview, live preview, quality confirmation, listing submission and simulated transient photo-upload failure followed by successful retry.
- Mobile/desktop layout, Hebrew RTL, 320px viewport and no uncaught page errors passed. This is WebKit emulation, not physical iPhone/Safari acceptance.
- Permanent backup: [backup-388-0a10ed2](https://github.com/Almogharari/automarket/releases/tag/backup-388-0a10ed2); ZIP size 4,910,564 bytes.
- ZIP SHA-256: `84afa09d601a3a684c44aa20f5f6c9b209d32c1cbffbc9ba48729a50fd130b5f`.
- Existing HTTP integration journey independently verifies actual photo upload, privacy while pending review and public access after approval.

## 2026-12-27 — v4.9.72 seller listing and photo publication — VERIFIED
- GitHub Actions backup #384: **259 tests passed, 0 failed**; doctor 5 passed, 0 failed, 1 expected warning (no local `.env` in CI); UI/source checks and continuity check passed with 18 handoff artifacts.
- Production container startup/health and persistent SQLite/uploads passed. ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #139: PASS — iPhone 13 emulation, Hebrew RTL, search input, 320px narrow viewport, desktop layout and no uncaught page errors. Not a physical iPhone/Safari acceptance test.
- Permanent backup: [backup-384-a6df253](https://github.com/Almogharari/automarket/releases/tag/backup-384-a6df253); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,905,622 bytes).
- ZIP SHA-256: `782a34f1fc04c3f8b2e38e5251e7ee369b9ab685aab1748d15117fc1fbb3b536`.
- Added an end-to-end integration test for seller creation → photo upload → pending privacy → admin approval → public listing/photo access → seller publication notice and inventory image state.

## 2026-12-27 — v4.9.72 seller correction and rejection recovery — VERIFIED
- GitHub Actions backup #382: SUCCESS; added seller review journey integration test. The complete validation, production-container smoke test, persistent SQLite/uploads, workspace persistence, ZIP integrity, SHA-256 and clean restore all passed; all workflow jobs and steps completed successfully.
- Mobile WebKit #137: PASS — mobile and desktop browser checks completed.
- Permanent backup: [backup-382-28400df](https://github.com/Almogharari/automarket/releases/tag/backup-382-28400df); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,902,119 bytes).
- ZIP SHA-256: `0b91de5b256530596d2c0ede1e011851db89a58fde97faeb0d68deb6e3ef97b3`.
- Added integration coverage for correction request and seller notification, marking the notice read, corrected resubmission, rejection notification, blocking edits to rejected listings, and creating a distinct corrected replacement listing.
- Application version remains v4.9.72; no paid services or deployment changes.

## 2026-12-27 — v4.9.72 seller review notifications — VERIFIED
- GitHub Actions backup #381: **257 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning because no local `.env` file is present; continuity check passed with 18 handoff artifacts; production container startup/health, persistent SQLite/uploads, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #135: **PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px narrow viewport, desktop layout and no uncaught page errors.
- Permanent backup: [backup-381-b2bb68d](https://github.com/Almogharari/automarket/releases/tag/backup-381-b2bb68d); ZIP `AutoMarket_v4_9_72_workspace.zip` (4,896,693 bytes).
- ZIP SHA-256: `949e9ca0f969173f05d320b4aedb5ab0492999cba9edd6bf0c41c8a8ddd0f4ab`.
- Regression tests verify that approval notifications are persisted for the seller and that the notification center routes review actions correctly.
- All GitHub Actions jobs and steps completed successfully.

## 2026-12-27 — v4.9.72 seller review notifications — VERIFIED
- Added seller notification on successful listing approval/publication.
- Added actionable links in the notification center for correction, rejection, and approval states. Actions mark the notification read and navigate to the correct seller workflow.
- Added regression assertions for persisted approval notification and action routing.

## 2026-12-27 — v4.9.71 verified seller publishing status guidance
- GitHub Actions backup #376: **256 tests passed, 0 failed, 0 skipped**; doctor 5 passed with one expected missing-local-.env warning; production container startup/health, persistent SQLite/uploads, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #130: **PASS** — iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught JavaScript errors.
- Permanent backup: [backup-376-30980f7](https://github.com/Almogharari/automarket/releases/tag/backup-376-30980f7); ZIP `AutoMarket_v4_9_71_workspace.zip` (4,680,318 bytes), SHA-256 `5703b66ea3cfbe62ae233c57a95f04e5d6b7e8dfa52d772dfec9108ae7c0d7ec`.
- All 4 new seller-publishing guidance regression tests passed as part of the 256-test suite.
- Source and standalone preview are byte-identical. GitHub Actions backup workflow #375 and WebKit workflow #130 both completed successfully.

## 2026-12-27 — seller publishing status guidance (v4.9.71)
- Added seller-facing next-step guidance for published, pending-review, needs-changes, rejected, paused and sold states.
- Added regression tests for all status branches, direct correction/resubmission, rejected-listing safety, responsive styling and accessible status announcements.
- Source and standalone preview are byte-identical. Validation completed successfully in backup #376 and WebKit #130; all 256 tests passed.

## 2026-12-27 — seller bulk action status safety
- Disabled bulk controls unless every selected listing is in a status supported by that operation: price/pause require published, resume requires paused, and sold accepts published/paused.
- Select-visible now reflects checked, partially checked and empty states. Search/status/age filter changes clear selection and recalculate bulk action eligibility.
- Added regression coverage for status compatibility, partial selection and filter reset.
- GitHub Actions backup #370: **252 tests passed, 0 failed, 0 skipped**; production container startup/health, persistent database/uploads, clean restore, ZIP integrity, SHA-256 and preview/source identity passed.
- Mobile WebKit #125: PASS — iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught JavaScript errors.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-370-59c9178.
- ZIP: 4,462,806 bytes; SHA-256: `ed8eaa1d8fd2fc61357d0a05cbb657f5f2bf7adb1dbddaf3ae619a7faf02a337`.
- Application version remains v4.9.70; no paid infrastructure or public deployment.

- Seller inventory now clears the selected-count indicator and visible-selection checkbox whenever search, status or age filters change; this prevents stale bulk-action feedback after the displayed cards are replaced.
## 2026-12-26 — buyer saved-vehicles empty-state recovery
- Improved the buyer saved-vehicles page to distinguish an account with no saved cars from a search/filter combination with no matching cars.
- Truly empty favorites now provide a direct return to vehicle search; no-match results provide a one-tap clear-search-and-filter action and return focus to the search field.
- Added a regression test for both states and the reset behavior.
- Kept the standalone v4.9.70 preview byte-identical to `public/index.html`.
- GitHub Actions backup #364: **249 tests passed, 0 failed, 0 skipped**; workspace reconstruction, production-container health/persistent storage, clean restore and permanent ZIP/SHA-256 release passed.
- Mobile WebKit #119: PASS — iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught JavaScript errors.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-364-853638a.
- ZIP: 4,459,136 bytes; SHA-256: `2cab09cc54e0413685883cc24646a53b197baf64da2a81fb63e2eb88ab70b544`.
- Application version remains v4.9.70; no paid infrastructure or public deployment.

## 2026-12-26 — buyer search interaction and URL restoration regression
- Added WebKit mobile browser assertions for hero search URL synchronization, invalid min/max price range rejection without replacing the current URL, budget quick-filter activation/deactivation, SUV category shortcut state, and filter restoration after a full page reload.
- The new reload regression exposed a real initialization-order defect: the first listing fetch could run before query-string filters were restored and overwrite the selected filter state.
- Fixed the startup order in the served HTML and synchronized v4.9.70 preview byte-for-byte.
- Mobile WebKit workflow #114: PASS — iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout, all buyer-search interactions and no uncaught JavaScript errors.
- GitHub Actions backup #359: **248 tests passed, 0 failed, 0 skipped**; production container health, persistent storage, workspace reconstruction, clean restore and permanent ZIP/SHA-256 release passed.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-359-338832c.
- ZIP: 4,454,800 bytes; SHA-256: `28cb89c70df6d27f6cf5da83f24829351ac08c0a838bd2701cc3ee17902957f9`.
- Application version remains 4.9.70; no paid infrastructure or public deployment.

## 2026-12-26 — expanded WebKit accessibility audit
- Extended browser smoke checks to validate accessible names for visible links, alt attributes on all images, a non-empty page title and exactly one main landmark, in addition to visible buttons, fields and dialogs.
- Mobile WebKit workflow #110: PASS — iPhone 13 emulation, 320px viewport, Hebrew RTL, desktop layout, no horizontal overflow, no uncaught JS errors and all accessibility assertions passed.
- GitHub Actions backup #355: **248 tests passed, 0 failed, 0 skipped**; production-container smoke test, workspace reconstruction, permanent release and artifact upload passed.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-355-9876beb
- ZIP SHA-256: `4b68f76e3d1c6b42e713dd92411c70587796356717d6489e9ba18a65dea61aac`.
- Test-only update; application version remains 4.9.70. No paid infrastructure was provisioned.

## 2026-12-26 — accessible controls and dialogs
- Added WebKit accessibility smoke checks for visible buttons, form fields and dialogs.
- Fixed missing accessible names on the admin token input and seller profile dialog.
- Kept the v4.9.70 preview synchronized byte-for-byte with public/index.html.
- GitHub Actions #352: **248 tests passed, 0 failed, 0 skipped**; workspace reconstruction, production-container smoke test, permanent release and artifact upload passed.
- Mobile WebKit #108: PASS — iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout, no uncaught JavaScript errors and all visible controls/dialogs expose accessible names.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-352-fd10e58
- ZIP SHA-256: `0ecb147e0a6b69ba8292f37a23f35bb1dd3b3187d72999495cfe1eaf952cc04a`.
- Paid hosting/object storage remain intentionally unprovisioned; development and CI continue without cost.

## 2026-12-26 — encrypted S3-compatible off-site backup
- Added optional AWS Signature V4 uploads for encrypted live-data snapshots; no runtime dependencies added.
- Uploads AES-256-GCM encrypted objects and publishes the authenticated manifest last. Remote HTTP, incomplete credentials, unsafe paths and symbolic links are rejected.
- Local encrypted snapshot is retained if remote upload fails; backup wrapper restarts the service through its existing exit trap.
- Mock object-storage integration tests cover successful upload, manifest-last ordering, configuration validation and failure preservation.
- GitHub Actions #348: **248 tests passed, 0 failed, 0 skipped**; production container smoke test, source reconstruction/package and permanent backup passed.
- Mobile WebKit workflow #104: PASS.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-348-ac743ec
- ZIP SHA-256: `9473485a8c20cb7d8567e8c758bcffe15e9dfe050f56bb0524fc4d453e12dfb3`.
- Real provider credentials, bucket lifecycle/retention, scheduling and remote restore remain unconfigured.

## 2026-12-25 — verified handoff baseline refresh
- Automatic backup #343: SUCCESS; workspace reconstruction/validation/package, production-container smoke test, persistence, permanent release and secondary artifact upload passed.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-343-eacfb2f; workspace ZIP and SHA-256 sidecar verified.
- ZIP SHA-256: d35902447eb1f272836021c3c8dfc0751fce0ddad6929a9a7d70be98ba261399.
- Mobile WebKit workflow #99: SUCCESS; mobile and desktop browser checks passed.
- No application code or test behavior changed. Latest recorded full suite remains #325: 241 passed / 0 failed / 0 skipped.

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
- Added AES-256-GCM encrypted snapshots of SQLite and uploaded photos, with scrypt-derived key, authenticated manifest and per-file SHA-256.
- Backup requires explicit confirmation that the app is stopped; SQLite WAL is checkpointed and integrity checked.
- Restore requires explicit confirmation, decrypts into staging, checks manifest authentication, file hashes, SQLite integrity and foreign keys, and refuses to overwrite existing data.
- Added Compose backup profile and separate local backup volume with 14-snapshot default retention. Off-site replication remains a hosting setup requirement.
- GitHub Actions #310: **236 passed, 0 failed, 0 skipped**; Docker Compose, image build, container health, persistent data paths passed. WebKit workflow #68: PASS.
- Backup ZIP integrity and clean restore: PASS.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-310-ae4cca3
- SHA-256: `c50ce0f57b4c5c90299e7ebf56c83a7a9f5027015c503a6d8a61d11eb2f461f2`.

## 2026-12-24 — v4.9.70 production security hardening
- Production logout and logout-all now clear the session cookie with the Secure attribute.
- HSTS is sent only for production HTTPS requests directly or via an explicitly trusted TLS proxy; plain HTTP receives no HSTS.
- Regression tests cover baseline security headers, trusted-proxy HSTS and logout cookie flags.
- GitHub Actions #305: **232 passed, 0 failed, 0 skipped**; doctor, UI, continuity, Docker Compose, image build, production container health and persistent SQLite/upload storage passed.
- WebKit workflow #63: PASS.
- Backup ZIP integrity, SHA-256 and clean restore: PASS.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-305-5b2ec96
- SHA-256: `73287477336cdc588dbda6729983bc28431b58eb22319e9739d6cbcf2f623ec2`.

- 2026-12-24 — Production Docker deployment baseline
- Added a Node.js 22 production image and hardened Compose configuration: non-root user, read-only root filesystem, dropped capabilities, localhost-only port binding and a persistent named volume for SQLite plus uploaded photos.
- GitHub Actions #300: **229 tests passed, 0 failed, 0 skipped**; doctor, UI, continuity, Compose config, image build, production container startup, health endpoint and persistent database/upload storage passed.
- WebKit workflow #58: PASS.
- Backup: ZIP integrity, SHA-256 and clean restore passed. Release: https://github.com/Almogharari/automarket/releases/tag/backup-300-a2cdf1a.
- SHA-256: `ac70541dc1e2fc91809b28f1c36a0723212fb07ca210b11cf6cd66b69ede2448`.

- 2026-12-23 — Favorite API input validation
- Added HTTP regression coverage for missing, null, numeric, blank, object, array and oversized listing IDs.
- Verified malformed IDs return HTTP 400 before favorite creation; no favorite rows are written. A valid missing listing returns 404; a valid published listing can still be favorited.
- Validation: PASS — GitHub Actions #295, **229 tests passed, 0 failed, 0 skipped**; doctor 5 passed / 1 expected .env warning; UI check and continuity check passed.
- WebKit: PASS — workflow #53, iPhone 13 emulation, Hebrew RTL, 320px viewport, search, desktop layout and no uncaught JavaScript errors.
- Backup: ZIP integrity, SHA-256 and clean restore verified. Release: https://github.com/Almogharari/automarket/releases/tag/backup-295-1addccf.
- SHA-256: `9187f36fd9bca51d11809255dbb2a4264f219c80a519ed0c605b558244defb9f`.

- 2026-12-23 — Favorite API input validation
- Added regression cases for malformed listing IDs and verified the request is rejected before any favorite is written.
- Validation: pending GitHub Actions; no passing result is claimed yet.

- 2026-12-22 — Business tenant self-favorite boundary
- Added HTTP regression coverage for owner/admin/sales ownership markers in listing collection and detail responses, blocked tenant self-favorites, exclusion from own-tenant buyer alerts and successful external buyer notifications.
- Validation: PASS — GitHub Actions #291, **228 tests passed, 0 failed**; WebKit workflow #50 passed. All backup workflow steps succeeded; ZIP integrity, SHA-256 and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-291-8f87ced.
- SHA-256: `fc361c89565509c55dde25d9a363b5d3b6be0c2d9dcec7a2904e924a8bc46a6c`.

- 2026-12-22 — Bulk inquiry follow-up date validation
- Bulk inquiry updates now validate calendar dates without calling toISOString on an invalid Date, returning HTTP 400 for impossible dates instead of an internal server error.
- Added HTTP regression checks for invalid month and normalized-but-impossible day values; both preserve the inquiry's existing follow-up date.
- Validation: GitHub Actions #265 — **227 tests passed, 0 failed**; WebKit workflow #24 passed. Backup ZIP, SHA-256, integrity and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-265-80635c1.
- SHA-256: `b3c4bec5169651d3b4cd46bbf4957098e3ce84301ed0d29299a51850776b3f77`.

- 2026-12-22 — Origin scheme / CSRF regression
- Added tests for same-host wrong-scheme rejection, trusted reverse-proxy HTTPS handling, and unchanged user data after rejected requests.
- Validation: PASS — GitHub Actions #263, **227 tests passed, 0 failed**; WebKit workflow #22 passed. Backup ZIP, SHA-256, integrity and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-263-26a5c21.
- SHA-256: `ea292416b47531732927e621716616c874f67600fa9038bfc5279930baecfeaa`.

- 2026-12-22 — Final verified handoff
- GitHub Actions #260: **226 tests passed, 0 failed**; all validation and backup steps succeeded.
- WebKit workflow #19: PASS — iPhone 13 emulation, 320px viewport, Hebrew RTL, search input, desktop layout and no uncaught JavaScript errors.
- Backup SHA-256, ZIP integrity and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-260-f2ea1f2.
- SHA-256: `7bbb7ae4746e7b7ea006c43c6fad44de0a16ebca21a71ef7937c05416f463824`.

- 2026-12-22 — WebKit, admin authorization and production preflight
- Added admin API authorization regression coverage; invalid/missing credentials cannot read or mutate administrative data.
- Added production preflight checks and deployment readiness documentation.
- WebKit workflow #18: PASS — iPhone 13 emulation, 320px viewport, Hebrew RTL, search input, desktop layout and no uncaught JavaScript errors.
- GitHub Actions #259: **226 tests passed, 0 failed**; backup SHA-256, ZIP integrity and clean restore passed.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-259-b93cb2e.
- SHA-256: `914fe14862752a5082723b2b36f14f5c24bf01ac48c82fda932f2927f2e5e4f5`.

- 2026-12-22 — Bulk inquiry ID validation
- Added HTTP regression coverage proving bulk assignment and bulk update reject mixed valid/invalid ID arrays atomically and preserve existing data.
- Validation: PASS — GitHub Actions #239, **222 tests passed, 0 failed**; backup ZIP, SHA-256, integrity and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-239-ce3343a.
- SHA-256: `e1196f1b8460e000bce511cad6e0f779addf6aa0a77f7de440ed733d4dad482d`.

- 2026-12-22 — Team inventory task authorization
- Added a dedicated HTTP test proving task lists are tenant-scoped, cross-tenant task updates and creation are rejected without writes, and sales users cannot access task administration.
- Validation: PASS — GitHub Actions #237, **222 tests passed, 0 failed, 0 skipped**; backup ZIP, SHA-256, integrity and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-237-ef7bbab.
- SHA-256: `e056d2b7c992c0ee34fa233ba54efde99b40e647ecd5924b70a70a56f11149cb`.

- 2026-12-22 — Business inquiry metrics tenant scope
- Added regression coverage proving a business admin sees top-listing inquiry counts from the business tenant.
- Validation: PASS — GitHub Actions #235, **221 tests passed, 0 failed, 0 skipped**; backup ZIP, SHA-256, integrity and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-235-303bc40.
- SHA-256: `6c2c02b1510d0e3b6a9dcdc369171871e81330893552dba61d644300bb72bcfe`.

- 2026-12-22 — Business self-inquiry authorization
- Added regression coverage for owner, admin and sales accounts attempting to inquire about their own business listing. All are rejected and no inquiry is written.
- Validation: PASS — GitHub Actions #233, **220 tests passed, 0 failed, 0 skipped**; doctor, UI and continuity checks passed. Backup and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-233-0f874a5.
- SHA-256: `d71a2fa820da92b0fd02eb456106fcd86f6b337b4f0ab18948bd08b9362a67f8`.

- 2026-12-22 — API request-body validation
- Regression coverage verifies malformed JSON, null, arrays, strings and numbers are rejected with HTTP 400; no invitation records are created.
- GitHub Actions #230: `npm run validate` PASS — **219 tests passed, 0 failed, 0 skipped**; doctor, UI and continuity checks passed. Backup and clean restore verified.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-230-d8a0243.
- SHA-256: `94cf04c5bf12d43db89a271b6a1ce7e841ddd55badba292bcde8172627fe920a`.

## 2026-12-22 — buyer and seller acceptance journey expansion
- Extended the end-to-end HTTP journey to cover seller inventory retrieval, pausing a published listing, public-search removal, resuming into pending review, and admin republishing before public visibility returns.
- Existing journey continues to cover listing creation, buyer search/detail, favorites, inquiry submission, seller inbox, notifications and tenant isolation.
- Product version 4.9.69. GitHub Actions #228: `npm run validate` PASS — **218 tests passed, 0 failed, 0 skipped**; doctor, UI and continuity checks passed. Backup and clean restore verified. Release: https://github.com/Almogharari/automarket/releases/tag/backup-228-feed7d2. SHA-256: `53473a189d912dfd8a3a1d5cc42684da7c3efbff2bb49c115b7ad5b8b6d400cf`.

## 2026-12-21 — per-account listing report rate limit
- Added a five-reports-per-15-minute account-scoped limit to the listing report endpoint.
- Added HTTP regression coverage proving the sixth report is rejected and a second buyer remains unaffected.
- Product version 4.9.69; validated in GitHub Actions #228 — 218 tests passed, 0 failed, 0 skipped.

# AutoMarket — Test Report

## 2026-12-21 — report ownership and team tenant isolation
- Added HTTP regression coverage proving business owners and their team members cannot report their own listings, while independent buyers can still submit reports.
- Product version 4.9.68.
- GitHub Actions #222: `npm run validate` PASS — **217 tests passed, 0 failed, 0 skipped**; doctor, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean-restore contents verified.
- Verified release: https://github.com/Almogharari/automarket/releases/tag/backup-222-66d0436.
- SHA-256: `7fb6d7ae7237da982b1111daf4fa8795394d24a6c63cd68cf511a039b4d648b8`.

## 2026-12-20 — business conversion and team membership isolation
- Added HTTP regression coverage proving both direct admin package assignment and plan-request approval reject conversion of an existing team member into a business owner.
- Rejected operations leave membership, account type and pending request state unchanged.
- Product version 4.9.67.
- GitHub Actions #219: `npm run validate` PASS — **216 tests passed, 0 failed, 0 skipped**; doctor 5 passed / 1 expected missing-local-.env warning, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean-restore contents verified.
- Verified release: https://github.com/Almogharari/automarket/releases/tag/backup-219-6d8c203.
- SHA-256: `7cd41d5055447b2e8966cf3ef961ca7e399554fd8b58b87b75e15dc34678a5bc`.

## 2026-12-20 — business owner team invitation isolation
- Added a regression proving a business owner cannot accept another business's team invite.
- The API returns 409, leaves the invitation unaccepted and creates no membership; normal private-user invitation acceptance remains covered.
- GitHub Actions #213: `npm run validate` PASS — **215 tests passed, 0 failed, 0 skipped**; doctor, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean-restore contents verified.
- Verified release: https://github.com/Almogharari/automarket/releases/tag/backup-213-e3f417c.
- SHA-256: `8ffab1b1c13410f4b41142e02debb2392474f4625ba22d9d8f4a8da66e7f49c6`.

## 2026-12-20 — listing view analytics tenant integrity
- Added a team-member HTTP regression for own-business listing views.
- Team member visit returns 404 and does not write an analytics row; public visitor deduplication remains covered.
- GitHub Actions #210: `npm run validate` PASS — **215 tests passed, 0 failed, 0 skipped**; doctor, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean-restore contents verified.
- Verified release: https://github.com/Almogharari/automarket/releases/tag/backup-210-aab585f.
- SHA-256: `f7a66e96f0933b3d217cb23ad8550584aaa95a86fc856de989b6fe7722443666`.

## 2026-12-20 — mobile layout readiness safeguards
- Added a static test for the mobile viewport, RTL document direction, narrow-screen CSS breakpoint, safe-area insets, touch-action and reduced-motion safeguards.
- GitHub Actions #207: `npm run validate` PASS — **215 tests passed, 0 failed, 0 skipped**; doctor, UI and continuity checks passed.
- Backup ZIP, SHA-256, ZIP integrity and clean-restore contents verified.
- Verified release: https://github.com/Almogharari/automarket/releases/tag/backup-207-e058cd0.
- SHA-256: `8f1588e6b4a3a461be3ad24e76ce5a0c0ee0f41b5853703d95409444d6cae7d1`.
- Documentation backup verification: GitHub Actions #208 succeeded; ZIP integrity and clean restore passed.
- These static checks do not replace testing on a physical iPhone/Safari device.

## 2026-12-20 — team plan-management authorization
- Added API checks for admin and sales team accounts across GET /api/me/plan, GET /api/me/plan-request and POST /api/me/plan-request.
- Team accounts receive 403 and no plan request is written; business owner plan access remains available.
- GitHub Actions #203: `npm run validate` PASS — **214 tests passed, 0 failed, 0 skipped**; doctor, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean-restore contents verified.
- Verified release: https://github.com/Almogharari/automarket/releases/tag/backup-203-ae7e209.
- SHA-256: `a08e45f6a0d9253b232c0468c7405dfa3fa68f0d25d2721e0c2983576483b245`.

## 2026-12-20 — team API data minimization
- Added HTTP checks proving sales users only receive their own basic membership record and no team seat/invitation details; owners retain member list and seat data without employee metrics.
- GitHub Actions #200: `npm run validate` PASS — **214 tests passed, 0 failed, 0 skipped**; doctor, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean-restore contents verified.
- Verified release: https://github.com/Almogharari/automarket/releases/tag/backup-200-87dd833.
- SHA-256: `f3cc91b256154c613fce48c11ef05a0a4372bf93fa684b1f670087b13d501cc3`.

## 2026-12-20 — photo upload abuse throttling
- Added an HTTP regression for the 30-attempt per-business/IP upload limit. The first valid upload succeeds, duplicate uploads remain rejected, and the next attempt is throttled with 429 without creating extra image records.
- GitHub Actions #197: `npm run validate` PASS — **214 tests passed, 0 failed, 0 skipped**; doctor, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean-restore contents verified.
- Verified release: https://github.com/Almogharari/automarket/releases/tag/backup-197-06d1693.
- SHA-256: `1770da12b3737f06826d23d28724a8eb9d282f48e1f5d7ea7569b1a86ea5e35b`.

# AutoMarket — Test Report

## 2026-12-20 — photo upload publication-race regression
- Added a concurrent HTTP regression that publishes a listing while its photo upload body is being received.
- The upload transaction rechecks the listing status and returns the listing to pending review, preventing an unreviewed new image from remaining on a published listing.
- GitHub Actions run #193: `npm run validate` PASS — **213 tests passed, 0 failed, 0 skipped**; doctor, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean-restore contents verified.
- Verified release: https://github.com/Almogharari/automarket/releases/tag/backup-193-1218b2d.
- SHA-256: `b4862cd12c2f9e7fd953ae500ee0afef9390ef7ef347d83f7028b2b1fd4251a9`.


## 2026-12-19 — malformed bulk listing input rejection
- Added HTTP regression coverage for invalid ID types in bulk price and bulk status requests.
- The server rejects the entire request with 400; valid listing records and price history remain unchanged.
- GitHub Actions run #191: `npm run validate` PASS — **212 tests passed, 0 failed, 0 skipped**; doctor, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean-restore contents verified.
- Verified release: https://github.com/Almogharari/automarket/releases/tag/backup-191-f9c8331.
- SHA-256: `34883c348982673a58e1035c026187e4dede8c273670ffad4f94182bf1416d50`.


## 2026-12-19 — seller inquiry authorization and tenant isolation
- Added an HTTP integration test covering owner inquiry visibility, assigned-only sales visibility, cross-business bulk assignment/update rejection, no partial mutation, and sales-role restrictions.
- GitHub Actions run #183: `npm run validate` PASS — **212 tests passed, 0 failed, 0 skipped**. UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean-restore contents verified.
- Verified release: https://github.com/Almogharari/automarket/releases/tag/backup-183-8dddbbc.

# AutoMarket — Test Report

## 2026-12-19 — mixed-tenant bulk listing atomicity
- Added an HTTP integration test for mixed-owner bulk price and bulk status requests.
- Verifies 404 rejection, no partial update to the owned listing, no price-history write, and no mutation to the foreign listing.
- Validation result pending GitHub Actions.

## CSRF Origin guard — 2026-12-19
- Added cross-origin HTTP regression tests for team invitation creation/acceptance/revocation, team member removal and seller-profile updates.
- The test asserts 403 responses and confirms database state is unchanged; same-origin and no-Origin compatibility are covered.
- Moved the Origin guard ahead of all route handlers so early state-changing routes cannot bypass it.
- GitHub Actions run #179: `npm run validate` PASS — 210 tests passed, 0 failed, 0 skipped. UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean-restore contents verified. Release: https://github.com/Almogharari/automarket/releases/tag/backup-179-74b9176.
- Real-device iPhone Safari and production checks were not run.

---

## Team management authorization hardening — 2026-12-19
- Added an isolated HTTP integration test covering invitation revocation and team-member removal across two business tenants.
- Assertions cover cross-tenant isolation, sales-role restrictions, admin-vs-admin hierarchy, self-removal denial, and owner removal authority.
- GitHub Actions run #177: `npm run validate` PASS — 208 tests passed, 0 failed, 0 skipped. Doctor: 5 passed / 1 expected missing-local-.env warning; UI check and continuity check passed.
- `npm run backup` and `npm run verify-backup`: PASS — SHA-256, ZIP integrity and clean-restore contents verified. Release: https://github.com/Almogharari/automarket/releases/tag/backup-177-e3909d9.
- Real-device iPhone Safari and production checks were not run.

---

## Validation hardening — notification ownership isolation
- Added HTTP regression assertions for cross-account notification read attempts, anonymous read attempts and preservation of the owner's unread count.
- GitHub Actions run #164: `npm run validate` PASS — 207 tests passed, 0 failed, 0 skipped; doctor, UI and continuity checks passed.
- `npm run backup` and `npm run verify-backup`: PASS. Release: https://github.com/Almogharari/automarket/releases/tag/backup-164-757cc87.

---

## AutoMarket v4.9.59 — saved-search alert accuracy
- Corrected new-listing notifications to apply the same normalized all-token text matching as public search.
- Added an end-to-end test for Hebrew niqqud and rejection of partial query matches.
- `npm run validate`: PASS — 206 tests passed, 0 failed, 0 skipped; UI and continuity checks passed. Backup ZIP, SHA-256 and clean restore: PASS. GitHub Actions run #155 published https://github.com/Almogharari/automarket/releases/tag/backup-155-b85951d.

---

## AutoMarket v4.9.58 — saved-search management
- Added account-area controls to update saved-search filters from the current search, rename searches and pause/resume new-listing alerts.
- Expanded API regression coverage for ownership, authentication, invalid/empty filters and alert setting validation.
- `npm run validate`: PASS — doctor 5 passed / 1 expected warning (local `.env` intentionally absent); UI check passed; continuity check passed (12 handoff artifacts and byte-identical preview/source); **206 tests passed, 0 failed, 0 skipped**.
- `npm run backup` and `npm run verify-backup`: PASS — ZIP integrity, SHA-256 and clean-restore contents verified.
- GitHub Actions run #139 completed successfully and published release `backup-139-fabd943` with the workspace ZIP and SHA-256 sidecar.
- Real-device iPhone Safari, production deployment and live external integrations were not run.

---

## AutoMarket v4.9.57 — buyer saved-search quick action
- Connected the search toolbar save button and the no-results state to the existing saved-search endpoint.
- Added login handoff, search-name prompt, user feedback and coverage for empty-filter/20-search-limit errors.
- Regression test added for both entry points.
- `npm run validate`: PASS — doctor 5 passed / 1 expected warning (local `.env` intentionally absent); UI check passed; continuity check passed (12 handoff artifacts and byte-identical preview/source); 205 tests passed, 0 failed, 0 skipped.
- `npm run backup` and `npm run verify-backup`: PASS — ZIP integrity, SHA-256 and clean-restore contents verified.
- GitHub Actions run #105 completed successfully and published release `backup-105-735e994` with the workspace ZIP and SHA-256 sidecar.

---

## AutoMarket v4.9.54 — duplicate price-reference card fix
- Removed the duplicated government price-reference card from the vehicle registry UI.
- Added assertions that the card ID and link ID each occur exactly once.
- Automated validation: pending GitHub Actions.

---

## AutoMarket v4.9.54 — validation pending

- Added a Ministry of Transport public price-list reference beside the vehicle-registry lookup.
- Added explicit limitations disclosure and regression coverage.
- Automated validation: pending GitHub Actions.

---

## AutoMarket v4.9.53 — price reduction discovery

- Added an HTTP integration test that seeds a real reduction, an initial price record, and a price increase, then verifies only the current reduction is surfaced and prioritized.
- Added UI assertions for the new sort option and transparent asking-price explanation.
- `npm run validate`: PASS — doctor 5 passed / 1 expected warning (local `.env` intentionally absent); UI check passed (4 inline scripts, 194 unique IDs); continuity check passed; 199 tests passed, 0 failed, 0 skipped.
- `npm run backup` and `npm run verify-backup`: PASS — ZIP integrity, SHA-256 and clean-restore contents verified.
- GitHub Actions run #35 completed successfully and published the permanent v4.9.53 release archive plus SHA-256 sidecar.
- Branch protection on `main` remains unavailable through the current GitHub connection permissions; this does not affect the verified backup workflow.

---

## AutoMarket v4.9.52 — recovered source validation

- Source basis: complete v4.9.48 workspace archive plus the v4.9.52 standalone preview recovered from the Library.
- Restored UI source and preview are byte-identical.
- Added static regression coverage for searchable make/model/city pickers in the seller edit form and the dynamic year maximum.
- Backend source is inherited from v4.9.48; no later backend modifications are represented as verified.
- npm run validate: PASS — doctor 5 passed / 1 expected missing-local-.env warning; UI check passed (4 inline scripts, 194 unique IDs); continuity check passed; 194 tests passed, 0 failed, 0 skipped.
- Browser rendering, physical iPhone Safari, production deployment and live third-party integrations are not claimed.

## AutoMarket v4.9.48 — consolidated acceptance validation
- Added an HTTP + filesystem regression proving listing deletion removes both image metadata and the actual uploaded image file.
- Existing full suite covers listing edit, moderation, pause/resume/sold/reopen, delete, seller authorization, tenant isolation, photo upload/retry/privacy, concurrent quotas and buyer-to-seller inquiry journey.
- `npm run validate`: PASS — doctor 5 passed / 1 expected missing-local-`.env` warning; UI check passed (3 inline scripts, 193 unique IDs); continuity check passed (12 handoff artifacts); 192 passed, 0 failed, 0 skipped.
- `npm run backup` and `npm run verify-backup`: PASS — archive integrity, SHA-256, clean restore, embedded release manifest/Git identity, restored clean Git tree and preview/source identity verified.
- Interactive browser, physical iPhone Safari, production environment and live third-party providers were not available for this run.

# AutoMarket v4.9.45 — validation report

Date: 2026-12-14

- Source base: verified and revalidated v4.9.44 workspace (Git HEAD `1f63285`, package version `4.9.44`) restored in this working session.
- Added one full HTTP integration journey across seller publishing, admin review, public search/detail, buyer inquiry submission, seller inbox and notifications.
- Added cross-tenant and anonymous-access assertions for the seller inbox.
- Targeted smoke suite: 115 passed, 0 failed, 0 skipped.
- `npm run validate`: PASS — doctor 5 passed / 1 expected warning (local `.env` intentionally absent); UI structural check passed (3 inline scripts, 193 unique IDs); continuity/version/preview identity passed; 190 tests passed, 0 failed, 0 skipped.
- Real browser, iPhone Safari, production deployment and live external integrations were not run.

---

# AutoMarket v4.9.44 — validation report

Date: 2026-12-14

- Source recovery: restored the v4.9.33 workspace archive from Library; its SHA-256 sidecar matched and ZIP integrity passed. This is the newest complete workspace ZIP found in Library. The v4.9.34–v4.9.43 ZIP files were not present, although later preview/checksum artifacts were visible; their source changes are therefore not treated as recovered.
- Change: debounced local seller-draft saves now retain the originating account ID and draft snapshot. Account changes reset form values, local photo selections and wizard position before the next account draft is initialized.
- Regression tests: account-bound delayed save behavior and account-switch cleanup.
- `npm run validate`: passed — doctor 5 passed / 1 expected missing-`.env` warning; JavaScript syntax and UI integrity passed; continuity/version/preview identity passed; 189 tests passed, 0 failed, 0 skipped.
- `npm run backup` and `npm run verify-backup`: passed; ZIP integrity, embedded manifest, clean restore, clean Git tree and preview/source identity passed.
- The generated archive includes a matching `.sha256` sidecar; the final checksum is verified after the final release commit.
- Real-browser, iPhone Safari, external-provider and production tests were not performed.

---

# AutoMarket — Test Report

Recovery validation is run against the recovered source tree. The base v4.9.19 archive passed before frontend recovery: 179 tests passed, 0 failed, 0 skipped; UI structural check passed; doctor had one expected warning because `.env` is intentionally excluded from Library backups.

The v4.9.27 recovered build validation results are appended after `npm run validate`.

## v4.9.27 recovered build validation
- `npm run validate`: PASS.
- Doctor: 5 passed, 1 expected warning (no local `.env`; secrets are excluded from backups).
- `npm run check`: PASS; 3 inline scripts, 192 unique IDs.
- `npm test`: 180 passed, 0 failed, 0 skipped.
- Added regression coverage for seller review summary, explicit confirmation, editing/cancel path, seller-declaration disclaimer and in-flight submission guard.
- Real iPhone Safari, production integrations and deployment were not run.

- Library upload attempt: throttled by platform (retry available in approximately 9 hours); local ZIP and SHA-256 are retained and verified.

## v4.9.28 continuity release
- Added continuity check to the validation pipeline; results recorded after final run below.
- Added regression coverage for release metadata, required handoff files and preview/source byte identity.
- Final `npm run validate`: PASS — doctor 5 passed / 1 expected missing-`.env` warning; UI check passed (3 inline scripts, 192 unique IDs); continuity check passed (12 required handoff artifacts, version alignment and preview/source identity); 181 tests passed, 0 failed, 0 skipped.
- Real iPhone Safari, production integrations and deployment were not run.


## v4.9.29 product stabilization
- Added focused account navigation: listings, buyer messages and seller profile remain visible; buyer-only tools and session controls are grouped under a collapsed secondary section.
- Fixed literal `${...}` placeholders in new-listing photo upload progress, success and partial-failure messages.
- Full validation results are recorded after the v4.9.29 run below.

- Final `npm run validate`: PASS — doctor 5 passed / 1 expected missing-`.env` warning; UI syntax/structure check passed (3 inline scripts, 193 unique IDs); continuity check passed (12 handoff artifacts, version alignment and preview/source identity); 183 tests passed, 0 failed, 0 skipped.
- HTTP smoke check: `/api/health` returned `ok: true`, version `4.9.29`; `/` returned the Hebrew RTL app shell.
- Real-device iPhone Safari and production integrations remain untested.


## v4.9.30 backup recovery verification
- `npm run validate`: PASS. Doctor: 5 passed, 1 expected warning (no local `.env`, excluded from backups).
- UI check: PASS; 3 inline scripts and 193 unique IDs.
- Continuity check: PASS; 12 handoff artifacts, health/startup/footer version alignment and byte-identical preview/source.
- Automated tests: 184 passed, 0 failed, 0 skipped.
- Added clean temporary extraction and validation of the embedded manifest, Git commit, required files and preview/source identity. Backup creation now runs the clean-restore verifier automatically.
- Real iPhone Safari, production deployment and external integrations were not tested.


## v4.9.32 Git-clean backup integrity
- `npm run validate`: PASS. Doctor: 5 passed, 1 expected warning (no local `.env`, excluded from backups).
- UI check: PASS; 3 inline scripts and 193 unique IDs.
- Continuity check: PASS; 12 handoff artifacts, version alignment and byte-identical preview/source.
- Automated tests: 184 passed, 0 failed, 0 skipped.
- Backup creation now refuses a dirty or untracked Git working tree; clean-restore verification rejects archives whose extracted tree differs from the embedded commit. Historical tracked preview files are retained in the archive.
- Real-device iPhone Safari, production deployment and external integrations were not tested.

## v4.9.32 extended runtime and recovery verification — 2026-12-13
- Retrieved the v4.9.32 workspace archive and its matching SHA-256 sidecar from the Library; source archive checksum matched before extraction.
- `npm run validate`: PASS — doctor 5 passed / 1 expected warning (local `.env` intentionally absent); UI check passed (3 inline scripts, 193 unique IDs); continuity check passed (12 handoff artifacts); 184 tests passed, 0 failed, 0 skipped.
- Isolated HTTP smoke test against a fresh temporary SQLite database: 8/8 passed — health/version, homepage HTML, public listing search, anonymous auth state, protected seller listings, protected plan endpoint, vehicle-registry transparency status, and unknown API 404 behavior.
- `npm run backup`: PASS — full validation rerun, clean Git source confirmed, versioned ZIP created, SHA-256 generated, ZIP integrity passed, and automatic clean restore passed.
- `npm run verify-backup`: PASS — checksum, ZIP integrity, manifest/version, recorded Git commit, clean restored worktree, required artifacts and byte-identical preview/source all verified.
- Backup SHA-256: `2ab0779d8f2f1de18a2a81652837502dc7864b05c4b9fb18c051cf37c3d51e35`.
- Real-device iPhone Safari, interactive browser E2E, production deployment, and live third-party integrations were not tested in this environment.
- Headless Chromium launch was available, but navigation to both the local HTTP app and the local preview was intercepted by the environment's organization policy page ("site is blocked"). Therefore no browser-rendered UI assertions are counted as passed; manual/interactive browser E2E remains outstanding.


## v4.9.32 — unpublished photo privacy regression
- Added an HTTP-level test proving that direct photo URLs are private for pending-review and paused listings, available to the seller account owner, unavailable to unrelated accounts, public after publication, and unavailable after deletion.
- `npm test`: 185 passed, 0 failed, 0 skipped.
- `npm run validate`: PASS — doctor 5 passed / 1 expected missing-`.env` warning; UI check passed (3 inline scripts, 193 unique IDs); continuity check passed (12 handoff artifacts); 185 tests passed, 0 failed, 0 skipped.
- Real-device iPhone Safari, interactive browser E2E, production deployment and external integrations remain untested.


## v4.9.33 seller authorization and tenant-isolation audit
- Added two HTTP integration tests in `test/listing-authorization.test.mjs`.
- Covered: owner/admin seller inventory reads; sales-role denial; cross-tenant read isolation; private media access for admin vs sales/outsider/anonymous; listing edit authorization; photo upload/order/delete authorization; status changes; listing deletion; deleted-listing media denial; and per-tenant plan quota accounting.
- Targeted test run: 2 passed, 0 failed, 0 skipped.
- Existing baseline before the new tests: `npm run validate` passed with 185 tests, 0 failed, 0 skipped.
- No authorization flaw was reproduced in the tested routes. This is a regression-coverage release; no production authorization behavior was changed.
- Real iPhone Safari, interactive browser E2E, production deployment, live database concurrency and external integrations remain untested.

## AutoMarket v4.9.48 — transactional seller listing deletion
- Added HTTP lifecycle regression coverage for deleting a published listing, removing it from public search, denying private detail access after deletion, recording the actual prior status in the audit log, and rejecting repeat deletion with 404.
- Seller deletion now reads the current status under `BEGIN IMMEDIATE`; the status tombstone, audit event and image-record cleanup commit atomically. Physical image files are unlinked only after commit.
- Updated release-version assertions in older test suites to expect v4.9.48; historical test names remain unchanged.
- Final `npm run validate`: PASS — doctor 5 passed / 1 expected warning (local `.env` intentionally absent); UI check passed (3 inline scripts, 193 unique IDs); continuity check passed (12 handoff artifacts, release version alignment and byte-identical preview/source); **192 tests passed, 0 failed, 0 skipped**.
- Real browser, iPhone Safari, production deployment and live third-party integrations were not run.
- Backup and clean-restore results are recorded in the v4.9.48 checkpoint after packaging.

## v4.9.57 — current-source CI revalidation
- Revalidation triggered after aligning the package version with the server/API and adding the matching preview artifact.
- Final validation and backup outcome are recorded by this workflow run.


## 2026-12-19 — Buyer acceptance journey extension
- Extended the v4.9.45 HTTP end-to-end journey with buyer favorites creation/list retrieval and buyer sent-inquiry retrieval after submitting an inquiry.
- Existing journey assertions still cover seller listing submission, admin publication, public search/detail, seller inbox, cross-tenant isolation, anonymous inbox denial and seller notification.
- `npm run validate`: PASS — 207 passed, 0 failed, 0 skipped.
- GitHub Actions run #173 completed successfully; backup ZIP, SHA-256, clean restore and secondary artifact verified.
- Physical iPhone Safari and interactive browser acceptance remain unverified.


## 2026-12-28 — Public search seller-contact privacy
- Added an HTTP integration regression to the approved public listing detail journey: the same listing must appear in public search, preserve its seller-profile identity, and omit all phone, email, password and session-token fields.
- GitHub Actions backup #450: **275 passed, 0 failed, 0 skipped**. Doctor: 5 passed / 1 expected missing-local-`.env` warning. UI check: 4 inline scripts, 198 unique IDs. Production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Mobile WebKit #203 passed: iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught JavaScript errors. Physical iPhone/Safari remains untested.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-450-259ab99
- ZIP SHA-256: `a852a64ddbbf61f4adf832d71f9ef7de9ab32c4d8c8c36bde342ea6e46402ec6`.


## 2026-12-29 — Numeric public-search filter validation
- Fixed unified validation for malformed, negative, decimal and out-of-range numeric filters; inverted price/year/mileage ranges are rejected with field-specific 400 responses.
- Preserved explicit zero values for supported numeric filters and expanded the zero-boundary regression case.
- GitHub Actions backup workflow #465: **PASS** — full `npm run validate`, backup creation and verification, ZIP integrity, SHA-256, clean restore, and production container startup/health with persistent SQLite and uploads.
- Mobile WebKit workflow #218: **PASS** — iPhone 13 emulation, Hebrew RTL, search input, 320px viewport, desktop layout and no uncaught page errors. Physical iPhone/Safari remains untested.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-466-294d13d
- ZIP SHA-256: `9d1db058c1ad4ce58bb891da2b778739cc6e909db998f8e3e15a05295dc4fe23`.


## 2026-12-29 — Seller listing photo lifecycle browser acceptance
- Corrected the browser fixture: the initial photo upload is intentionally intercepted to test retry behavior, so it does not create a real database photo. The lifecycle journey now uploads two distinct real images before testing reorder and removal.
- End-to-end WebKit journey passed: add photos to published listing; verify moderation and public hiding; approve; verify both photos in seller inventory; reorder and confirm persistence/re-review; remove selected photo; verify remaining photo and re-review; approve and verify public listing/photo.
- GitHub Actions backup run #475: **280 tests passed, 0 failed**. Production container startup, health and persistent storage passed.
- Mobile WebKit passed on iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught page errors. Physical iPhone/Safari remains untested.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-475-e9d4dc6
- ZIP SHA-256: `cc5e53e2d1e370ff1007740da451adc962e6956842b79d12afa63de02eeb6203`.


## 2026-12-29 — Seller inquiry notification navigation and read-state isolation
- Fixed notification-to-inbox navigation to await the actual asynchronous inbox loader instead of awaiting a DOM click (which returns immediately). The exact inquiry card is now scrolled into view, focused and highlighted after rendering.
- Added stable notification ID attributes and browser coverage that opens the precise notification, confirms focus/highlight on the linked inquiry, and verifies all other notification read states remain unchanged.
- GitHub Actions backup #479: **280 passed, 0 failed**; production container startup, health and persistent storage passed.
- Mobile WebKit acceptance passed, including the complete inquiry navigation assertion and mobile/desktop layout checks. Physical iPhone/Safari remains untested.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-479-91a1328
- ZIP SHA-256: `1a8df61f9290ee4e8bc8b05815de6edca1c0bf9536792c049b459eec8d7e2711`.


## 2026-12-29 — Buyer/seller inquiry privacy browser acceptance
- Added a second authenticated buyer to the end-to-end browser journey. The second account cannot read the first buyer's inquiry history or seller inbox, cannot see or delete the seller's notification, and cannot change the seller's inquiry.
- Verified the seller's original notification remains present and the inquiry remains closed after the unauthorized attempts.
- GitHub Actions backup #481: **280 passed, 0 failed**; production container startup, health and persistent storage passed.
- Mobile WebKit acceptance passed with the additional cross-account privacy assertions. Physical iPhone/Safari remains untested.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-481-884255d
- ZIP SHA-256: `200a78fd6b29c1e173c9308f580d9a6941e8bbc1518da735cd6dad8b5ef00647`.


## 2026-12-29 — Concurrent listing quota coverage across every package
- Expanded the simultaneous final-slot submission regression from the private plan to private/basic/advanced/premium quotas (5/15/30/50). For every package, exactly one concurrent submission succeeds and the other is rejected; no quota overshoot occurs.
- GitHub Actions backup #483: **280 passed, 0 failed**; production container startup, health and persistent storage passed.
- Mobile WebKit workflow passed. Physical iPhone/Safari remains untested.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-483-cb19513
- ZIP SHA-256: `79e834390a6573c561ef4de6a6c6f1b1a0951ff60ac148ca88cf2ac583ca0491`.


## 2026-12-29 — Saved-search and price-alert isolation
- Added HTTP coverage for saved-search account privacy, owner-only deletion, paused alert behavior and duplicate prevention after a listing is already published.
- Added price-drop coverage proving a target-price alert is delivered only to a buyer who favorited the listing and enabled price alerts; muted and unrelated accounts receive none.
- GitHub Actions backup #485: **282 passed, 0 failed**. Doctor 5 passed / 1 expected missing-local-`.env` warning; UI, continuity, production container health and persistent storage passed.
- Mobile WebKit workflow #237 passed: iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught page errors. Physical iPhone/Safari remains untested.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-485-37352bb
- ZIP SHA-256: `44c90b42e57dc9e112f92eab355b9c9d7c625aaeff4f6df003f7290c856276d1`.


## 2026-12-29 — Saved-search and buyer target-price WebKit coverage
- Expanded browser acceptance for saved-search create, pause/resume alerts, rename, apply, filter update and delete.
- Added a buyer favorites flow that persists a personal target price and verifies price-drop preference disable/re-enable in the notification center.
- Added browser regression fixes for temporary filter cleanup and account navigation disclosure state.
- GitHub Actions backup #494: **282 passed, 0 failed**; doctor 5 passed / 1 expected missing-local-`.env` warning; UI/continuity, production container health and persistent storage passed.
- Mobile WebKit workflow #246 passed: saved-search management, favorites/target price and notification preferences, plus iPhone 13 emulation, RTL, 320px and desktop layout. Physical iPhone/Safari remains untested.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-494-19dfc00
- Workspace ZIP SHA-256: `eb4abe6fc866a0a2a94c6811534cce75be9e00bcf056f73fbdd0868ae7806280`.


## 2026-12-30 — Buyer favorites security and listing-state validation
- Added HTTP regression coverage for anonymous denial, seller owner/admin/sales self-favorite denial, separate buyer records, private note/status/target-price isolation, owner-only delete, and invalid target-price non-mutation.
- Verified pending-review, paused and sold listings cannot be added to favorites; published listing remains eligible.
- GitHub Actions backup #520: **283 passed, 0 failed, 0 skipped**. Doctor 5 passed / 1 expected missing-local-`.env` warning; UI and continuity checks passed; production container startup, health and persistent storage passed; archive integrity, SHA-256 and clean restore passed.
- Mobile WebKit #52779351082 passed: iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught errors. Physical iPhone/Safari remains untested.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-520-f9da11a
- ZIP SHA-256: `cb39319cf1a0acf6219e3704c31565a1353772d1ae1e4d31280880791b7deb4d`.


## 2026-12-31 — Saved-search apply browser validation
- Extended the buyer saved-search journey to click the actual Apply control and wait for the real public listing request with the saved Toyota/Haifa filters.
- Verified HTTP 200 and a valid `items` response before asserting restored filters and URL state.
- WebKit: PASS. Backup validation: **286 passed, 0 failed, 0 skipped**; doctor 5 passed / 1 expected missing-local-`.env` warning; production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup #541: [backup-541-68f8e30](https://github.com/Almogharari/automarket/releases/tag/backup-541-68f8e30). SHA-256: `6191ae940389debc08cf4e53791f1df38ced33e6840a05d4d6c3d14e63a5e66b`.


## 2026-12-31 — Seller listing editor visible-action browser validation
- Changed the seller listing edit journey to click the actual “עריכת מודעה” action in the listing card instead of calling `editMyListing()` directly.
- The full browser flow still verifies saving, re-review moderation state and public search visibility.
- WebKit workflow #52918770632: PASS. Backup workflow #52918770615: **286 passed, 0 failed, 0 skipped**; doctor 5 passed / 1 expected missing-local-`.env` warning; UI/continuity, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup #543: [backup-543-a8dc087](https://github.com/Almogharari/automarket/releases/tag/backup-543-a8dc087). ZIP SHA-256: `6200173f2635f9c74002772cf3b962f14e694b32a1fc8ebf2d62b2229951f46e`.


## 2026-12-31 — Saved-search visible controls and mobile filter-state browser validation
- Buyer browser acceptance now exercises the visible Save, alert pause/resume, rename, Apply, update-filter and Delete controls; verifies persistence and the actual public listings response for saved filters.
- Corrected the mobile test to reopen the advanced filter panel after applying search filters and to inspect visibility before interacting with it.
- WebKit workflow #52944144252: PASS — iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught page errors. Physical iPhone/Safari remains untested.
- Backup workflow #52944144310: **286 passed, 0 failed, 0 skipped**; doctor 5 passed, 1 expected missing-local-`.env` warning; UI/continuity, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup #551: [backup-551-03a7d57](https://github.com/Almogharari/automarket/releases/tag/backup-551-03a7d57). ZIP SHA-256: `ddb40591521591d6069378319060442dd908a84082507dd50167a0b04373aebd`.


## 2026-12-31 — Listing report prompt cancellation and visible browser flow
- Fixed a cancellation bug where dismissing the report-reason prompt was coerced to numeric zero and could accidentally select the first report reason.
- Browser acceptance now clicks the visible report control, verifies Cancel produces no report request, submits a valid report through both prompts, and confirms the admin can resolve it.
- Validation and backup pending GitHub Actions; do not treat this batch as verified until both browser and backup workflows complete successfully.

- First backup attempt #52958843004 stopped at the preview/source identity check because the standalone preview had not been updated with the UI fix. The preview is synchronized in the follow-up commit; full validation and backup retry are pending.

- WebKit attempt #52958945380 reached the report UI but failed because the same listing also appeared in the recently viewed section, making the test locator ambiguous. Scoped the locator to the main results list; rerun pending.

- WebKit attempt #52959195221 failed because the earlier saved-search rename test left a temporary `window.prompt` override in place. The report journey now deletes that override to restore the native browser prompt before its cancellation and submission assertions.

- WebKit attempt #52959460350 verified no request on cancellation, but the subsequent native prompt interaction timed out. The successful UI submission now uses a deterministic prompt stub after the native cancellation check, and still asserts the real report POST returns HTTP 201.

- WebKit attempt #52959794179 failed at the final uncaught-error check because deleting the temporary prompt override removed `window.prompt` in WebKit. The cancellation branch now uses a deterministic `null` prompt stub rather than deleting the global; valid UI submission remains HTTP-verified.


## 2026-12-31 — Listing report cancellation safety — verified
- Fixed prompt cancellation and empty input so they do not submit a listing report; only reason choices 1–6 are accepted.
- WebKit run #309 passed the visible report control journey: Cancel creates no POST, valid selection submits a report, and admin resolution completes.
- Backup run #559: 286 passed, 0 failed, 0 skipped; doctor 5 passed / 1 expected CI missing-local-.env warning; UI/continuity, production container health, persistent storage, ZIP integrity, SHA-256 and clean restore passed.
- Release #559: [backup-559-ef0bb85](https://github.com/Almogharari/automarket/releases/tag/backup-559-ef0bb85). ZIP SHA-256: `a0f1df8afb6b23f124f93edec0003ba1aa80e02cbfa33309e4c11dc00c0d6f4b`.


## 2026-12-31 — Listing report authorization and duplicate protection — verified
- Added automated server security coverage for anonymous access, invalid reason, own-listing report rejection, unpublished listing rejection, accepted third-party published listing, message length cap, and duplicate report prevention with no extra database writes.
- GitHub Actions mobile WebKit run #53039149105: **PASS** — mobile iPhone 13 emulation, Hebrew RTL, 320px viewport, desktop layout and no uncaught page errors.
- GitHub Actions backup run #53039149114: **287 tests passed, 0 failed, 0 skipped**; doctor 5 passed, 0 failed, 1 expected warning because CI intentionally has no local `.env`; UI and continuity checks passed; production container startup/health, persistent database/upload storage, ZIP integrity, SHA-256 and clean restore passed.
- Permanent backup #561: [backup-561-5b92b91](https://github.com/Almogharari/automarket/releases/tag/backup-561-5b92b91). Workspace ZIP: `AutoMarket_v4_9_73_workspace.zip`, 5,286,664 bytes; SHA-256: `c440f5808893b383cb00244904b164192743999e6a5bd387f897de96874faba5`.
- App version remains v4.9.73. No production deployment or paid provider was activated.
