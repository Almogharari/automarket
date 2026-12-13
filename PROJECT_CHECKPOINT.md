## Recovered source checkpoint — v4.9.27

- Recovery source: newest complete AutoMarket workspace ZIP currently present in the ChatGPT Library was `AutoMarket_v4_9_19_workspace.zip` (the newest ZIP in the Library ZIP listing). The Library also contains `AutoMarket_v4_9_27_preview.html` and the matching SHA-256 text file, but no v4.9.27 workspace ZIP was available in the complete ZIP listing.
- Restored the v4.9.19 source archive into a fresh directory, validated it (179 tests passed), then recovered the v4.9.27 frontend from the Library's v4.9.27 preview. This restores the v4.9.20–v4.9.27 frontend visible in that preview, including compact mobile search, responsive comparison cards, detail quick navigation, managed-photo upload status, and explicit seller review/confirmation before listing submission.
- The seller submission review displays vehicle details, asking price, mileage, owners, city, selected photo count, completeness, seller declarations and quality warnings. Seller declarations are explicitly marked unverified; the price is explicitly an asking price. The seller must confirm before submission. Editing any field invalidates the approval, and an in-flight guard blocks duplicate submissions.
- Backend source was recovered from v4.9.19 and remains the v4.9.19 backend implementation; no later backend changes are claimed because no corresponding source archive was available. Server/package/preview version strings are synchronized to 4.9.27 for this recovered build.
- Added structural regression checks for the explicit seller confirmation and in-flight guard. Full validation results are recorded in TEST_REPORT.md after this recovery build.
- No real-device iPhone Safari test or production integration test has been performed.
- Backup package and checksum were generated locally and verified; Library upload was attempted but throttled by the platform until approximately 9 hours after 2026-12-13. The local archive is not described as a durable Library backup until a later upload and read-back succeed.

## Product constraints
- Keep AutoMarket a focused Israeli car classifieds marketplace, not a CRM.
- Buyer decides whether a vehicle suits them; do not score or judge the buyer's choice.
- Distinguish seller declarations from independently verified facts. Never imply external verification without a working integration.
- Reference-price comparisons based on AutoMarket listings must be labeled as asking prices, never completed sale prices.
- Seller account remains simple: business details, listing management, basic user seats only.
- Keep Hebrew RTL, mobile-first presentation and the personal area easy to find near the top.

## Next development focus
- Continue from this recovered source tree only after validating it. Prioritize a complete seller listing lifecycle audit (draft/edit/resubmit/status/photo recovery) and strengthen end-to-end regression coverage without adding CRM workflows.

## Latest checkpoint — v4.9.28
- Source baseline: the complete `AutoMarket_v4_9_27_workspace.zip` retrieved from the ChatGPT Library and verified against its matching Library SHA-256 (`6cea79f4c746f9bf4414eaf467790caa1e7482e110073f69f15621009ca6f992`); ZIP integrity passed.
- Baseline validation before changes: 180 tests passed, 0 failed; doctor 5 passed with one expected warning for missing local `.env`; UI check passed (3 inline scripts, 192 unique IDs).
- Added the missing `scripts/continuity-check.mjs` and `npm run continuity-check`; `npm run validate` now runs it automatically.
- Continuity check verifies all required handoff files, package/health/startup/footer version alignment, and byte-identical preview/source.
- Added `test/continuity.test.mjs`; bumped the package, server, UI, preview and relevant release assertions to 4.9.28.
- Real iPhone Safari, production integrations and deployment remain untested. The `.env` file is intentionally excluded from backups.
- Library source archive used for this batch: `/AutoMarket_v4_9_27_workspace.zip`; its checksum file is `/AutoMarket_v4_9_27_workspace.zip(3).sha256`.
- New release archive and Library read-back are pending final validation and packaging.
