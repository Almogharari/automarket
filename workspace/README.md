## v4.9.59 — saved-search alert accuracy
New-listing alerts now match the public search's normalized all-token semantics, avoiding false alerts from partial multi-word matches.

## v4.9.44 — Account-isolated seller draft autosave

Debounced draft writes are pinned to the account that scheduled them. Account changes clear the previous seller form and local photo selection before loading the next account draft.

## v4.9.33 — Seller tenant authorization audit

- Added security regression tests for owner/admin/sales roles, cross-business access denial, private photo access, listing lifecycle endpoints and per-tenant quotas.
- No code-level authorization flaw was reproduced in the audited routes.



- Release backups are now refused if the working tree contains uncommitted or untracked changes.
- Restored archives must have a clean Git status matching the embedded commit; all tracked release previews are retained to preserve that identity.

## v4.9.30 — Verifiable clean-restore backups

- Backup verification now extracts the generated ZIP into a fresh temporary directory and checks the embedded manifest, Git commit, required project files and preview/source identity.
- Backup creation automatically runs the clean-restore verifier before reporting success.

## v4.9.29 — Product stabilization and account simplification

- Grouped secondary account actions to keep the main seller workflow focused.
- Fixed dynamic photo-upload progress and partial-success messages.
- Added regression tests for these fixes and synchronized the release artifacts.

## v4.9.27 — Recovered seller review and mobile marketplace UI

- Restored the v4.9.27 frontend from the Library preview, including explicit seller review/confirmation before listing submission, compact mobile search, responsive comparison cards, detail quick navigation and managed-photo upload status.
- Backend source remains the v4.9.19 implementation because no later complete source archive was available; this recovery does not claim unverified backend changes.

## v4.9.19 — Simplified seller account experience

- Replaced the seller inquiry CRM-style workspace with a simple list of buyer messages and direct call/WhatsApp actions.
- Removed employee performance dashboards, inventory action recommendations, task creation and inquiry assignment controls from the seller-facing account UI.
- Kept only basic business-account user invitations, member removal and pending-invitation cancellation.
- Displayed the per-package user limits alongside listing quotas: private 5/1, basic 15/2, advanced 30/5, premium 50/10.

## v4.9.18 — Expired session cleanup

Expired sessions are removed on startup and when a stale token is presented. The token remains unauthenticated and cannot access account routes.

## v4.9.17 — Seat quota enforcement after downgrade

- Pending invitations continue to reserve package seats after a plan change. An invitation cannot be accepted if total reserved seats exceed the current plan.

## v4.9.15 — Search history scroll restoration

- Browser Back/Forward now restores the scroll position associated with each search state after the matching results reload.
- Search URLs and filter restoration remain shareable and backward-compatible.

## v4.9.14 — Search relevance

- Multi-word public search matches all terms across make, model, city and description.
- Deterministic tie-breaking keeps equal-value sorted results stable.
- Automated API regression coverage added.

## v4.9.13 — Photo upload retry

Partial photo-upload failures now expose an immediate retry action. Failed files are retained only in the active browser session; after a page reload, select them again from the seller listing area.

## v4.9.13 — Reliable seller draft restoration
- Accessible searchable dropdowns for make, model and city in the publishing form.
- Keyboard navigation and custom values are supported; model suggestions update with make selection.

## v4.9.8 — Single-business team membership and race-safe invitations
- A login can belong to only one business team; the database enforces this invariant.
- Invitation acceptance revalidates the invite and membership inside a serialized write transaction.
- Concurrent acceptances cannot grant access to two businesses.

## v4.9.7 — Atomic seller status transitions

Current release: **v4.9.59**. Buyers can now save their current search directly from the results toolbar or no-results panel. See `PROJECT_CHECKPOINT.md`, `TEST_REPORT.md` and `CHANGELOG.md` for verified implementation and validation details. See `PROJECT_CHECKPOINT.md`, `TEST_REPORT.md` and `CHANGELOG.md` for verified implementation and validation details.

## v4.9.7 — Atomic admin listing review decisions

See CHANGELOG.md for the latest changes.

## v4.9.3 — Atomic listing edits and resubmission
- Listing details, seller disclosures, audit/review history and buyer notices now commit atomically when an existing listing is edited.

## v4.9.2 — Published photo changes require review
- Added persistent per-listing photo order and safe migration of existing photos.
- Sellers can reorder photos in the inventory; the first photo is the cover.
- Order updates validate the complete image set and are committed atomically.
- New uploads append to the end; deletion compacts the remaining order.

# AutoMarket v4.9.44

## v4.8.0 — Saved vehicle availability and buyer updates

See CHANGELOG.md for the complete v4.8.0 changes.

## v4.7.0 — Resilient listing photo gallery
- Added a graceful, accessible fallback when a listing image cannot be loaded from storage.
- The gallery and full-screen viewer keep navigation and image counts usable when an image fails; failed thumbnails are labeled instead of showing broken-image icons.
- Selecting another image clears the prior fallback state.
- Added static regression checks for gallery failure handling.


## v4.6.0 — Duplicate photo protection
- Listing image uploads are fingerprinted with SHA-256 and duplicates within the same listing are rejected.
- A database uniqueness guard also protects against concurrent duplicate uploads.

## v4.5.0 — More complete seller listing preview
- The seller live preview now displays the selected cover photo and the total selected photo count.
- The preview includes accident, service-history, test-expiry and known-fault disclosures, explicitly labeled as seller declarations rather than independent verification.
- The preview uses text-only DOM updates for seller-provided disclosure content.

## v4.4.0 — Safer vehicle listing submissions
- Added strict server-side length and control-character validation for make, model, city, description and contact phone fields.
- Numeric listing fields now accept decimal digit strings only; exponent, hexadecimal and malformed numeric forms are rejected.
- Aligned the seller publishing form's character and numeric limits with the API.
- Added API regression tests for invalid and valid submissions.


## v4.2.0 — Safer saved-search management
- Replaced user-controlled inline JavaScript in saved-search cards with escaped data attributes and delegated event handling.
- Added resilient loading/error states, clear empty state, confirmation before deletion and accessible status feedback.
- Applying a saved search now clears stale homepage category selection and respects reduced-motion settings.

## v4.3.0 — Strict saved-search fuel filters
- Saved-search fuel values are restricted to the six supported fuel types and invalid values are rejected by the API.

## v4.1.0 — Homepage category shortcuts and accessibility

The five homepage vehicle categories now trigger real marketplace filters. SUV uses the body-type filter; hybrid and electric use the fuel-type filter; family and small-car shortcuts use text search. Selecting a category clears conflicting criteria, marks the active choice accessibly, and selecting it again clears it. The interface also respects reduced-motion preferences.

## v4.0 — Business inventory export permissions

Business owners and authorized admins can export their own inventory as CSV. Sales-role team members are denied, cross-business records remain isolated, and CSV formula-injection protection is retained.

## v3.99 — Portable seller listing drafts

Sellers can export a text-only JSON backup of an in-progress listing and import it on another device/browser. Import validates the file format, schema, allowlisted fields, individual field lengths and total payload size; replacing an existing local draft requires confirmation. Images and binary data are never exported. Treat backup files as private because they may contain contact details.

## v3.98 — Safer seller publishing continuity

Seller listing drafts are versioned, migrated safely, limited to 30 days, and restored using an allowlist. Pending saves flush on page exit. Photo selection rejects empty, unsupported and oversized files; photos remain outside local drafts and must be selected again after restore.

Hebrew RTL used-car marketplace prototype built with Node.js 22+ and SQLite. No external runtime packages are required.


## Business account user limits

Business package limits include the account owner: private 1, basic 2, advanced 5 and premium 10 users. Active team members and unexpired pending invitations reserve a seat. The server enforces capacity when creating and accepting invitations; the account UI displays current usage. These are account access limits only, not a complex employee-management system.


## Durable recovery and backups
- Read `CONTINUITY_PROTOCOL.md` before continuing development across chats or runtime resets.
- Run `npm run validate` before considering a batch complete.
- Run `npm run backup` to create a validated, versioned ZIP and SHA-256 file in the sibling `backups/` folder (or `AUTOMARKET_BACKUP_DIR`).
- Run `npm run verify-backup` to verify the latest matching archive.
- GitHub Actions automatically validates each committed development batch and publishes a versioned recovery release; no manual Library upload is required.

Current development release: **v4.9.59**. The latest update connects quick-save search actions to the existing saved-search API. Run `npm run validate` before packaging.
