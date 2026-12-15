# AutoMarket — Project Checkpoint

Last verified: 2026-12-15
Repository: https://github.com/Almogharari/automarket
Default branch: main
Visibility: public

## Current verified workspace

- Latest source workspace recovered and verified in this continuation: AutoMarket_v4_9_49_workspace.zip.
- Library SHA-256 matched exactly: e2093780a35740c28b038f5918a8ebc7f4450db620373b3f5c6991adc0085746.
- ZIP integrity passed; restored Git tree was clean at dd1e1acd4c9f725146983a1e0a863a0afadffcc8.
- v4.9.49 baseline validation passed: 192 tests, 0 failed.
- v4.9.50 has a checksum sidecar in Library (0109b97f987b0e2ed30bd2a6fcd36b2547e1c5e9117db4c097a877555b0ea3f1) but the matching ZIP was not available. Do not infer or restore its source from the sidecar.

## Latest verified development batch — v4.9.51

- Fixed the stale hard-coded 2027 maximum in both new-listing and seller-edit year inputs. Both now set the browser-side maximum to the current calendar year plus one, matching server validation.
- Added a regression test that executes the actual page script with a simulated 2027 date and verifies both forms set max=2028.
- npm run validate: PASS — doctor 5 passed / 1 expected missing-local-.env warning; UI check passed (4 inline scripts, 194 unique IDs); continuity check passed (12 handoff artifacts and byte-identical preview); 193 tests passed, 0 failed, 0 skipped.
- Release commit: 4aadf437d3d454fa8b895490cff70436e54ce53a.
- Backup ZIP SHA-256: d1c251ea24d4513b2ca81350b546533631cca5697f54089f4e85dfc1e10e1e41.
- ZIP integrity, clean extraction, embedded manifest, Git commit identity, clean restored tree and preview/source identity all passed.
- Uploading the v4.9.51 ZIP, checksum and preview to ChatGPT Library was rate-limited (upload limit; retry available after 19 hours). The generated ZIP and preview remain available in the continuation workspace; they are not yet a durable Library upload.

## GitHub repository status

- Repository is public and the connected account has read/write permissions.
- GitHub main still contains the older v4.9.48 recovery archive and documentation, not the complete extracted v4.9.51 source tree.
- The v4.9.48 GitHub Actions verification workflow completed successfully. It verifies only the v4.9.48 archive; it is not evidence for v4.9.51.
- Do not claim v4.9.51 has been pushed to GitHub until its actual source/archive is present there and verified.

## Product constraints

1. Focused Israeli vehicle classifieds marketplace, not a CRM.
2. Hebrew-first, RTL, mobile-first, polished and simple UX.
3. Main flows: browse/search, listing details, seller contact, publish and manage own listings.
4. Dealer accounts manage business details and vehicle ads; no complex employee-management or CRM workflows.
5. Package quotas: private 5 listings/1 user; basic 15/2; advanced 30/5; premium 50/10.
6. Revenue: advertising and promoted listings.
7. Nearby vehicle inspection centers are a future location-based feature.
8. Levy Yitzhak valuation only with lawful, reliable access or permission.
9. Asking prices are not completed sale prices; seller declarations are not independently verified facts.
10. After the website is complete, plan iOS/Android apps reusing the backend/API where practical.

## Remaining acceptance and launch gates

- Complete interactive browser and real iPhone Safari acceptance for browse, publish, edit, moderation, photo upload/retry and account flows.
- Configure production secrets, persistent hosting, backups, monitoring and deployment pipeline.
- Integrate approved vehicle data/valuation and inspection-center/map sources only where access and licensing permit.
- Implement payment/subscription and promoted-ad billing after provider selection and compliance review.
- Complete privacy, consumer-protection, accessibility and security review before public launch.
