## v4.9.19 — Focused marketplace seller account

- Replaced the seller-facing inquiry management console with a straightforward inbox of buyer messages, vehicle details, and direct phone/WhatsApp contact links.
- Removed seller-facing CRM elements: response-performance dashboards, inquiry status/priority workflows, private notes, follow-up scheduling, bulk assignment, inventory action recommendations and task creation.
- Kept basic business-account user support: invite by email address, copy/share invitation link, view members, remove a member and revoke a pending invitation.
- Made package seat limits visible alongside listing quotas: private 5 listings/1 user, basic 15/2, advanced 30/5, premium 50/10. Pending invitations continue to reserve a seat.
- Added UI regression coverage for the simplified seller account and removed CRM controls.

## v4.9.18 — Expired session cleanup

- Expired login sessions are deleted when their token is presented, rather than merely being ignored.
- Expired sessions already in the database are pruned during server startup.
- Added an HTTP regression test proving an expired token is rejected and its session row is removed.

## v4.9.17 — Seat reservations remain enforced after plan changes

- Invitation acceptance now checks total reserved seats (account owner, accepted members and all live pending invitations), not only accepted members.
- After a plan downgrade, pending invitations that exceed the new package capacity cannot be accepted until capacity is restored or excess invitations are revoked/expire.
- Added an HTTP regression test covering two pending invitations, downgrade to the basic plan, blocked acceptance, revocation and successful acceptance within quota.

## v4.9.16 — Release version consistency

- Synchronized the package version, health API, server startup message and visible footer at 4.9.16.
- Added a regression test that checks the release identifier across all four surfaces.

## v4.9.15 — Search history scroll restoration

- Search navigation now saves the scroll position of the current history entry before adding a new filter/search state.
- Browser Back/Forward restores the selected search URL and filter controls, reloads the matching results, then returns the page to that entry's saved scroll position.
- Added a regression test for history-state scroll persistence and restoration after result loading.

## v4.9.14 — Search relevance and deterministic sorting

- Search now treats a multi-word query as required terms, allowing terms to match across make, model, city and listing description.
- Single-character model terms (for example, model `3`) remain searchable.
- Search ordering now uses a stable listing-ID tie-breaker so equal-price/year/mileage results do not shuffle between requests.
- Added API regression tests for cross-field matching, description matching, all-term requirements and stable sorting.

## v4.9.13 — Business plan user-seat enforcement

- Added package seat limits: private 1, basic 2, advanced 5, premium 10 (including the account owner).
- Active members and unexpired pending invitations both reserve seats.
- Invitation creation is serialized in a SQLite immediate transaction to prevent concurrent overbooking.
- Invitation acceptance rechecks the current plan capacity, including after a plan downgrade.
- `/api/me/team` and `/api/me/plan` expose seat usage and remaining capacity; the seller account UI displays a compact usage line and disables invitations when full.
- Added regression coverage for basic-plan capacity, pending reservation, acceptance and full-seat rejection.

## v4.9.13 — Retry failed listing photo uploads

- Failed photo uploads are retained in the active browser session for the current listing.
- The upload status now offers an immediate retry action for failed files without asking the seller to select them again.
- Successful retries clear the retained failure queue; files are still not persisted across page reloads, so a later retry requires selecting them again.
- Added regression coverage for retry availability and queue cleanup.

## v4.9.11 — Reliable seller draft restoration

- Draft restore now applies the validated draft passed to it instead of requiring a second localStorage read. This makes imported backups and direct restores deterministic.
- Restoring a saved wizard step no longer gets blocked by forward-navigation validation for earlier steps; normal user navigation still validates required fields.
- Restore rejects empty/unsupported payloads with a clear status and import success is shown only when fields were actually restored.
- Added regression coverage for direct restore, wizard-step restoration, import feedback and text-only photo exclusions.

## v4.9.10 — Searchable vehicle pickers
- Added accessible searchable dropdowns to the seller publishing fields for make, model and city.
- Options open on focus or with an explicit dropdown control, filter as the seller types, and support arrow-key navigation, Enter selection and Escape dismissal.
- Custom values remain allowed; the list is a convenience rather than a restrictive catalog.
- Model options continue to refresh when the selected make changes.
- Added regression tests for picker wiring, keyboard/accessibility behavior and custom-value support.

## v4.9.8 — Single-business team membership and race-safe invitations
- Enforced one business-team membership per login with a database unique index, matching the product's single-business account model.
- Moved invitation validation and membership checks inside `BEGIN IMMEDIATE`; concurrent invitation acceptances can no longer attach one login to multiple businesses.
- Invitation acceptance now conditionally marks the invite accepted and rolls back membership creation if the invite changes or expires.
- Added a safe startup migration that retains the oldest membership if legacy duplicate memberships exist.
- Added an HTTP/SQLite race regression test proving that only one of two simultaneous business invitations can be accepted.

## v4.9.7 — Race-safe bulk inventory operations
- Moved bulk listing reads and eligibility validation inside `BEGIN IMMEDIATE`, preventing stale-state decisions during concurrent listing changes.
- Made each bulk status and price write conditional on the exact state/value observed under the lock and verified exactly one row changed.
- Kept the entire batch atomic across listing updates, audit activity, price history, review history and buyer notifications.
- Added regression tests that inject a failure on a later row and verify full rollback of earlier rows and related records.

## v4.9.6 — Atomic seller listing status transitions
- Wrapped individual seller pause, resume, sold and reopen actions in `BEGIN IMMEDIATE` transactions.
- Re-read ownership and current status while holding the write lock; status updates remain conditional on the observed prior status.
- Status, activity audit, buyer notifications and resubmission/reopen review history now commit or roll back together.
- Added HTTP integration coverage for pause → resubmit → admin publish → sold → reopen, invalid repeated transitions and public-search visibility.

## v4.9.6 — Seller correction resubmission lifecycle

- Added an HTTP/SQLite end-to-end regression test for a listing returned for corrections: seller edits and resubmits, disclosure and review history persist, the listing remains hidden from public search while pending, and only appears after an administrator approves it.
- Verified that the correction reason is cleared on resubmission and that the review history records the seller resubmission followed by the admin publication decision.
- Synchronized the visible UI, health endpoint, package version and release tests.

## v4.9.4 — Atomic admin listing review decisions

- Revalidated listing state after acquiring the SQLite write lock for every admin review decision.
- Checked conditional status updates affect exactly one row before recording review history or notifications.
- Kept status, review history, seller notification, publication price history and buyer alerts inside the same transaction.
- Added HTTP regression coverage for admin authorization, request-changes, rejection and publication persistence.
- Synchronized the startup log and visible footer with the release version.

## v4.9.3 — Atomic listing edits and resubmission
- Listing edits now update vehicle details, seller disclosures, status, activity history, review history and buyer notifications in one SQLite transaction.
- Added a conditional status update to prevent stale concurrent edits from overwriting a listing after its state has changed.
- Added an HTTP/SQLite integration regression test covering published-listing edits, seller disclosures, audit records and public-search visibility while under review.

## v4.9.2 — Published photo changes require review
- Adding, removing, or reordering photos on a published listing now moves it back to pending review.
- Photo changes, listing status transitions, seller activity and review history are committed atomically.
- Added an end-to-end regression test for published listing photo reorder/removal and audit history.

## v4.9.1 — Existing listing photo ordering
- Added persistent per-listing photo order and safe migration of existing photos.
- Added accessible seller controls to move photos left/right; the first photo is the cover.
- Added owner/admin-only atomic API validating the complete image set.
- New uploads append to the end; deletion compacts the remaining order.

## v4.9.0 — Searchable vehicle publishing fields
- Added searchable dropdown suggestions to vehicle make, model and city fields in the publish form.
- Model suggestions update when the selected/typed manufacturer changes; sellers can still enter models, makes and cities not present in the suggestion lists.
- Existing structured dropdowns for body type, fuel, transmission and vehicle condition remain native select controls.

## v4.8.0 — Saved vehicle availability and buyer updates
- Saved vehicles remain visible in the buyer's personal area when a seller pauses, sells, removes or resubmits a listing for review; the API returns the current listing status alongside private buyer tracking data.
- The saved-vehicle card explains why an unavailable listing cannot be opened, while preserving the buyer's notes, purchase stage, target price and next-action date.
- When a seller edits a currently published listing, buyers who saved it receive an in-app update explaining that the listing was sent for review and is temporarily unavailable.
- Listing-update notices respect each buyer's listing-update notification preference.
- Added regression coverage for unavailable saved vehicles and notifications after editing a published listing.

## v4.6.0 — Duplicate photo protection
- Added SHA-256 fingerprints for listing photos and a tenant/listing-scoped uniqueness guard.
- Rejects uploading the same image to the same listing twice with a clear 409 response; duplicate uploads do not consume the six-photo allowance.
- Added a database migration and a partial unique index so concurrent duplicate uploads cannot create duplicate records.
- Added an integration regression test for duplicate upload rejection.

## v4.5.0 — More complete seller listing preview

- Added the selected cover photo and photo count to the live publishing preview.
- Added a clear preview of seller-declared accident history, service records, test expiry and known faults.
- Explicitly labels these fields as seller declarations, not independent verification.
- Disclosure content is rendered with `textContent` to keep seller-entered values out of HTML parsing.

## v3.97.0 — Buyer favorite tracking and target-price clarity
- Added search across saved vehicles by make, model, year and city.
- Added quick filters for active purchase journeys, configured target prices, reached target prices, purchased vehicles and passed vehicles.
- Added live target-price gap feedback while editing, plus a clear reached-target state based on the current asking price.
- Clarified that the alert is an in-app notification and depends on the buyer's price-drop notification preference.
- Added saved-vehicle summary counts and accessible live result counts; preserved private notes, journey status, next-action dates and listing links.
- Added regression tests for the buyer tracking filters and target-price messaging.

## v3.96.0 — Personal target-price alerts
- When a saved vehicle's asking price crosses the buyer's personal target, the buyer receives a distinct target-reached alert instead of an ordinary price-drop alert.
- The alert is generated only on the crossing from above the target to at-or-below it, so later price edits do not repeatedly claim the target was newly reached.
- Target-price alerts respect the existing price-drop notification preference and work for both bulk seller price changes and listing re-publication with a lower price.
- Added integration coverage for target reached, target not yet reached and no duplicate target-reached alerts.

## v3.95.0 — Browser security and release consistency
- Added baseline browser security headers to API and static responses: MIME sniffing protection, frame embedding protection, strict referrer handling and disabled unused device capabilities.
- Added no-cache behavior for static app files so users receive the current interface after a release.
- Added a signed-in account action to revoke all active sessions across devices, with a confirmation step and account-scoped server enforcement.
- Synchronized the package, health endpoint, visible prototype version and startup log at 3.95.0.
- Added regression coverage for the response headers and reported application version.

## 3.94.0
- Added stable keyset pagination for the signed-in notification feed, with bounded page sizes, opaque cursors, and malformed-cursor rejection.
- Preserved unread totals across pages and kept account scoping in the notification query.
- Added an accessible load-more flow to the notification center and a composite feed index for stable keyset reads.

## v3.84 — Mobile vehicle-card readability
- Reworked search cards on common phone widths into full-width vertical cards with a wide 16:9 photo.
- Improved legibility and spacing for price, mileage, ownership, year, seller declarations and card actions.
- Kept desktop and tablet layouts unchanged; no new backend or CRM functionality added.

## v3.83 — More resilient search cards and clearer comparison feedback

- Vehicle card images that fail to load now fall back to a visible, accessible placeholder instead of leaving an empty image area.
- Comparison selection now confirms add/remove actions and shows the current selected count, including where the comparison panel is located.
- Comparison buttons expose a state-specific accessible label for screen readers.
- No change to seller CRM or business-management scope.

## v3.82 — Clearer, more reliable vehicle comparison
- Missing numeric values are explicitly shown as not provided and excluded from numeric advantage calculations; missing data is never interpreted as zero.
- Numeric highlights are labeled as relative advantages among the selected listings, not purchase recommendations.
- Added a keyboard-focusable horizontal comparison region, sticky attribute labels and responsive mobile sizing.
- Preserved the differences-only setting when the comparison is rerendered.
- Clarified missing vehicle details without changing seller-declaration provenance.

## v3.81 — Consistent seller test-expiry status across search cards
- Search cards now format seller-declared test dates consistently and distinguish expired, expiring within 30 days, valid, missing and malformed dates.
- The status is explicitly labeled as seller-provided and not externally verified; it is informational and does not rate the vehicle.
- Uses local calendar dates to avoid UTC date shifts in Hebrew/Israeli display.
- Added regression tests for the status helper and card integration.

# Changelog

## v3.72 — Direct vehicle sharing
- Added a share action to each vehicle detail page, using the device's native share sheet when available and a copy-link fallback otherwise.
- Shared vehicle URLs now carry a listing identifier and reopen that exact vehicle detail page when visited.
- Kept the share action inside the vehicle detail view and retained existing search state separately.
- Added regression tests for share controls and direct-link resolution.
- Moved share-button data into escaped data attributes and delegated clicks, avoiding user-controlled vehicle titles inside executable inline JavaScript.
- Validate listing IDs before creating share links and handle direct-link opening whether the document is still loading or already interactive.


## v3.70 — More useful buyer search and runtime cleanup
- Added server-side filters for minimum mileage and seller type (private seller or business/dealer).
- Included both filters in active-filter chips, independent removal, URL sharing and restoration.
- Fixed a stale optional CRM work-queue event binding left behind after simplifying the seller account; the missing legacy element can no longer interrupt marketplace initialization.
- Added integration tests for seller-type and mileage-range filtering, plus regression coverage for the removed control.


## v3.69 — Better publishing and photo control
- Allow sellers to add photos across multiple selections, up to six total.
- Add per-photo removal and ordering controls; the first image is clearly identified as the cover photo.
- Reflect selected photos in the live publishing readiness indicator.
- Include photo count in side-by-side vehicle comparison as factual information only.

## v3.68 — Clearer vehicle comparison
- Add a one-click view that filters the comparison table to rows where selected vehicles actually differ.
- Allow removing an individual vehicle directly from the comparison header without clearing the remaining selections.
- Keep the existing neutral comparison rules: numerical highlights are relative only to the selected cars and are not purchase recommendations.

# Changelog

## v3.66 — Buyer search clarity
- Show active search criteria as removable chips above results.
- Remove one filter independently or clear all filters.
- Keep shareable search URLs synchronized with the updated criteria.

## 3.65.0 — Back to a simple car marketplace
- Removed the CRM-style task center from the seller account navigation.
- Refocused the seller account around the essentials: listings, incoming inquiries, sent inquiries, favorites, saved searches, seller profile and notifications.
- Added a concise explanation that business accounts are for publishing and managing vehicles, with optional shared employee access—not a complex CRM.
- Hid advanced lead-performance and bulk-CRM panels from the primary seller experience; existing listing and inquiry data remain intact.
- Kept the buyer marketplace, vehicle search, comparison, listing details, seller storefronts, package quotas and inspection-center location flow intact.

## 3.64.0 — Actionable inventory tasks
- Added persistent listing tasks created directly from inventory action recommendations.
- Added due dates, default assignment to the signed-in owner/admin, task list and completion workflow.
- Restricted task creation and completion to business owners and admins; validated listing ownership and recorded task events in listing audit history.
- Added integration tests for creation, completion, actor attribution, sales-role denial and cross-business isolation.

# Changelog

## 3.64.0
- Added a seller-business inventory action center with prioritized, factual follow-up suggestions: correction requests, older listings without recent inquiries, long-pending review, and low recent exposure.
- Added a tenant-scoped authenticated API; only business owners and team admins can view the action center.
- UI clearly states suggestions are based on recorded listing age and activity, not vehicle quality or valuation.
- Added integration coverage for priority classification, tenant isolation, and role restrictions.

- Added a tenant-scoped listing activity ledger for status changes, price changes, listing edits and deletions.
- Records the authenticated actor separately from the business listing owner, including bulk actions.
- Business owners and team admins can operate on the business owner's inventory; sales staff remain denied from listing management.
- Added per-listing activity history to the team inventory panel, with explicit disclosure that older actions may predate audit logging.
- Added tenant isolation and role tests for listing actions and audit history.

## 3.61.0 — Business team inventory overview
- Added a tenant-scoped inventory snapshot for business owners and team admins.
- Shows listing status totals, views, inquiries, open inquiries, team-assigned inquiries and per-listing summaries.
- Excludes buyer contact details and explicitly distinguishes asking-price totals from sale value.
- Sales staff and cross-business users are denied access.
- Added endpoint and UI coverage for role permissions and tenant isolation.

## 3.60.0 — Bulk lead assignment for business teams

- Added atomic bulk assignment/unassignment for up to 50 inquiries.
- Enforced business ownership, team membership and owner/admin-only access; sales users cannot reassign leads.
- Added actor-attributed assignment history and bulk controls to the seller inbox.
- Added tests for role denial, reassignment, unassignment and UI availability.

## 3.59.0 — Business teams, lead assignment and role isolation
- Added tenant-scoped seller teams with owner, admin and sales roles.
- Added single-use, seven-day invitations; tokens are stored as hashes and acceptance requires the invited account email.
- Invitation delivery is manual share only; no email provider or automated delivery is claimed.
- Added lead assignment and reassignment, staff removal with assignment cleanup, and assigned-only sales access to inquiry data and actions.
- Kept inventory and package management outside staff permissions.
- Added per-member response and follow-up metrics based on actions recorded by that member after assignment.
- Added actor attribution for newly recorded contact, status and assignment events; legacy events remain unattributed.
- Added cross-business, invite lifecycle, assignment and staff authorization tests.

## 3.58.0 — Seller inquiry performance metrics
- Average first recorded response time, recorded response within 24 hours, inquiries without a recorded response, due follow-ups, contact actions, and top listings.
- Selectable 30-day, 90-day, or all-time range.
- Metrics rely only on activity recorded in AutoMarket; unlogged calls or messages are not inferred.

## v3.67 — Seller disclosures visible in search results
- Surface seller-declared accident history and service-record status directly on vehicle cards, so buyers can compare the information before opening each listing.
- Explicitly distinguish reported declarations from missing information; missing values are labeled as not stated, never treated as confirmation that no event occurred.
- Keep the disclosure wording neutral and avoid vehicle scoring or purchase recommendations.


## v3.74 — Search validation and reset consistency
- Added client-side validation for reversed minimum/maximum price, year and mileage ranges before search requests, plus independent API-boundary rejection for malformed ranges.
- Added accessible Hebrew inline feedback and native field validation for invalid ranges.
- Reset now clears free-text search, every filter, quick-filter state and sort order consistently.
- Removed a duplicate search request when clearing all active-filter chips.

## v3.73 — Progressive buyer search
- Added server-side pagination (24 listings per page), accurate total result counts, and a load-more interaction.
- Kept sorting and filters consistent across pages without adding pagination state to shareable search URLs.
- Failed additional-page loads preserve existing results and can be retried.
- Preserved the legacy response shape for API consumers that do not request pagination.


## v3.75 — Seller identity on vehicle cards
- Public search results now include the seller type and public business display name for business accounts, allowing buyers to distinguish private sellers from dealerships before opening a listing.
- Vehicle cards link directly to the existing public seller storefront.
- Private seller names are not added to public search payloads; private cards show only the seller type.
- Added responsive seller-chip styling and integration coverage for business storefront identity and private-name privacy.


## v3.76 — Accessible vehicle photo gallery
- Added previous/next controls to the primary vehicle gallery, with clear accessible labels.
- Added swipe navigation on touch devices and keyboard navigation on the dynamically rendered main image.
- Synchronized the main image, thumbnail state, enlarged viewer, photo counter and alternative text.
- Kept the existing gallery viewer and seller-uploaded photo order unchanged.


## v3.77 — Clearer asking-price history
- Replaced plain price-history text with a chronological timeline in vehicle details.
- Shows whether each recorded asking-price change was a decrease or increase, including the amount relative to the previous asking price.
- Clearly distinguishes asking-price history from completed sale prices and retains a helpful empty state.


## v3.78 — Safer seller contact details and clearer photo draft handling
- Added Israeli phone-number validation in the listing form and independently at the API boundary.
- Clarified that saved local listing drafts do not preserve selected image files.
- Improved photo upload progress and partial-failure messaging; progress counts only eligible files.
- Clarified the six-photo selection limit when additional files are chosen.

## v3.79 — Clearer vehicle-card disclosures
- Vehicle cards now surface seller-declared test expiry and known faults, with explicit 'not stated' labels when details are missing.
- Listing completeness is labeled as the scope of supplied details, not a trust or vehicle-quality score.
- Existing disclosure provenance remains seller-declared and unverified; no new facts are inferred.


## v3.80 — Structured seller disclosures and pre-publish review
- Listing quality checks now call out missing seller declarations about accident history, service records, test expiry and known faults, without treating missing information as evidence of no issues.
- Expired or soon-to-expire test dates are surfaced as informational prompts, not as a vehicle-quality judgement.
- The live publishing readiness preview now tracks the test-expiry date as a separate completion item.
- The pre-submit review groups findings into items requiring clarification and optional information that may improve buyer transparency.
- Completeness remains a measure of supplied listing details, not a trust, safety or vehicle-quality score.


## v3.86 — Safer shareable vehicle searches
- Validate URL-restored text filters for length and disallowed control/markup characters.
- Validate numeric query parameters against field-specific bounds before restoring them into the search UI.
- Restrict restored seller, body, transmission and sort values to supported options; unsupported sort values reset to newest-first.
- Preserve the existing shareable-search flow and all supported filter types.


## v3.87 — Publishing integrity and shared business photo access
- Made listing quota enforcement atomic under concurrent publish requests.
- Added shared photo upload/removal for business owners and admin team members, with business-level ownership.
- Made six-photo limit concurrency-safe and cleaned up uploaded files on database failure.
- Added per-photo removal controls to seller inventory.
- Added integration tests for quota races and team photo access.


## v3.88 — Complete saved-search filters and accurate alerts
- Saved searches now persist and restore all supported buyer filters, including minimum/maximum mileage, maximum owners, seller type and photo-only mode.
- Added strict allowlists, field-specific bounds and numeric range validation to saved-search creation.
- New-listing notifications now match all saved-search criteria against actual listing attributes, seller type and photo availability, preventing false-positive alerts.
- Added integration coverage for filter round-trips, invalid ranges and exact alert matching.


## v3.89 — Safer inspection-center discovery
- Validate geocoder coordinates before using them in proximity queries or map links.
- Treat OpenStreetMap website and phone tags as untrusted input; only expose HTTP(S) website links and validated phone values.
- Bound the in-memory inspection cache, remove expired entries, and refresh recently used entries to prevent unbounded growth.
- Reject control characters in location queries and add coverage for malformed search input and safe external-link handling.


## v3.90 — Safer buyer-to-seller inquiries
- Validate inquiry message length and reject disallowed control characters on the server.
- Detect accidental repeat submissions of the same message to the same listing by the same buyer within ten minutes.
- Disable the inquiry form during submission and provide clear sending, success and retry feedback.
- Bound and periodically prune rate-limit tracking keys to prevent unbounded memory growth.


## v3.91 — Atomic duplicate-inquiry protection
- Serialize duplicate detection and inquiry creation in one SQLite write transaction, preventing simultaneous requests from bypassing duplicate protection.
- Added concurrency coverage for inquiry persistence and seller notification deduplication.


## v3.92 — Concurrent saved-search quota integrity
- Enforced the 20-saved-search account limit inside a SQLite `BEGIN IMMEDIATE` transaction, preventing simultaneous requests from exceeding the limit.
- Added indexes for per-user saved-search listing and enabled-alert lookup.
- Added safe renaming for saved searches, with ownership checks and bounded input validation.
- Added an integration test with 28 simultaneous save requests; exactly 20 may succeed.


## v3.94 — Buyer notification controls
- Added account-scoped deletion for individual notifications and bulk deletion of read notifications only.
- Kept unread notifications intact during cleanup and added an index for unread notification lookup.
- Added integration tests for ownership boundaries and unread preservation.

## v3.98 — Safer seller publishing continuity
- Versioned seller listing drafts and safely migrate existing v1 local drafts to the new schema without losing valid text fields.
- Expire stale drafts after 30 days, discard malformed/future-dated drafts, and restore only allowlisted form fields.
- Flush pending draft saves when the page is being closed or navigated away from.
- Clarify that photos must be selected again after restoring a draft; photo binaries are never stored in the local draft.
- Reject empty image files and retain strict MIME, 5MB-per-photo and six-photo selection limits.

## v3.99 — Portable seller listing drafts
- Added text-only JSON export so sellers can back up an in-progress listing and move it between browsers/devices.
- Added import with strict format/schema checks, field allowlisting, per-field and total payload limits, and explicit confirmation before replacing the local draft.
- Kept images out of backup files and warned users that exported drafts may contain private contact information.
- Updated package, health endpoint, startup log and visible prototype version to 3.99.0.


## v4.0.0 — Business inventory export permissions
- Fixed seller inventory CSV export for business owners and authorized business admins by resolving the business account owner before querying listings.
- Restricted inventory export for sales-role team members, matching the existing inventory-management permission model.
- Kept export tenant-scoped and retained CSV formula-injection protection, UTF-8 BOM and no-store response behavior.
- Added integration coverage for owner/admin access, sales-role denial, unauthenticated access and cross-business isolation.


## v4.1.0 — Functional homepage vehicle categories and accessibility
- Connected the five homepage vehicle-category shortcuts to actual marketplace search filters instead of leaving them as decorative buttons.
- SUV applies the supported body-type filter; hybrid and electric apply the fuel-type filter; family and small-car shortcuts use the text search.
- Selecting a category resets conflicting filters, visibly marks the active choice, and selecting it again clears the category.
- Added accessible `aria-pressed` state and honors the operating system's reduced-motion preference across transitions and scrolling.


## v4.2.0 — Safer saved-search management
- Replaced inline JavaScript handlers that embedded user-controlled saved-search names with escaped data attributes and delegated click handling.
- Added explicit loading, retry and empty states for saved searches, plus confirmation before deletion and clearer success/error feedback.
- Kept saved-search controls account-scoped and encoded identifiers in API paths.
- Applying a saved search clears stale homepage category selection and respects reduced-motion preferences.


## v4.3.0 — Strict saved-search fuel filters
- Validate saved-search fuel filters against the same supported vehicle fuel types used by listing creation and marketplace filtering.
- Reject unsupported or fabricated fuel values instead of silently persisting them in a saved search that can never match.
- Added regression coverage for all six supported fuel types and an invalid fuel value.
- Updated the package, health endpoint, startup log, footer, and project checkpoint to v4.3.0.


## v4.4.0 — Safer vehicle listing submissions
- Added bounded server-side validation for make, model, city, description and phone fields, including control-character rejection while preserving ordinary multiline descriptions.
- Listing year, price, mileage and previous-owner count now require decimal integer input within the marketplace's supported ranges; exponent and hexadecimal representations are rejected.
- Matched the seller publishing form's maximum lengths and numeric ranges to the server's validation rules.
- Added integration tests covering invalid payloads and a valid listing submission.
- Updated package, health endpoint, startup log and visible prototype version to 4.4.0.


## v4.7.0 — Resilient listing photo gallery
- Added clear visual fallbacks for unavailable listing photos in the main gallery, thumbnails and full-screen viewer.
- Kept navigation, image counts and accessibility labels functional after an image load failure.
- Added regression checks and updated package, health endpoint, startup log and visible version.


## 4.9.9 — resilient seller photo uploads

- Continue uploading remaining photos when one image fails.
- Report partial success and identify failed filenames so sellers can complete uploads later.
- Preserve supported image formats, non-empty file checks, 5MB per-image limit and six-image cap.
- Add regression tests for upload-batch resilience and accurate status messages.


## v4.9.17 — Durable cross-chat recovery safeguards
- Added a mandatory continuity and recovery protocol so each new work session restores the newest verified Library archive rather than relying on temporary chat/runtime files.
- Added `npm run backup`: it runs full validation, includes source/tests/docs/preview/Git history, writes a backup manifest, checks ZIP integrity and generates a SHA-256 checksum.
- Added `npm run verify-backup` to validate archive checksum and ZIP integrity.
- Added a Git repository and committed the recovery workflow. `.env`, runtime data and `node_modules` are intentionally excluded from archives.
- Uploaded the verified workspace archive, checksum and standalone continuity protocol to the persistent ChatGPT Library.
