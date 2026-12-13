# AutoMarket project checkpoint — v4.9.44

## Latest development batch — v4.9.44
- Restored from the newest complete Library workspace ZIP available: v4.9.33. SHA-256 matched its Library sidecar and ZIP integrity passed before extraction.
- Important recovery boundary: the Library contained preview and checksum artifacts for v4.9.34–v4.9.43 but no corresponding complete workspace ZIP. Those conversationally described revisions are not assumed to exist in source. This checkpoint describes only the recovered v4.9.33 tree plus the v4.9.44 changes below.
- Fixed seller draft autosave account binding: scheduled writes capture the originating account ID and snapshot, so a delayed callback cannot persist one account’s data under another account key.
- Account changes reset the seller form, selected local photos and wizard position before initializing the new account’s draft.
- Regression tests cover delayed save account binding and account-switch cleanup.
- `npm run validate`: passed — doctor 5 passed / 1 expected missing-`.env` warning; UI and continuity checks passed; 189 tests passed, 0 failed, 0 skipped. Preview is byte-identical to `public/index.html`.
- Source change commit: `71933abab859183c1685734572ff9453abbf1d01`; subsequent release-documentation commits are captured in the archive Git manifest.
- Validation: `npm run validate` passed with 189 tests, 0 failures, 0 skipped; one expected missing-`.env` warning.

## Product constraints
- Focused Israeli vehicle classifieds marketplace, not a CRM.
- Hebrew RTL, mobile-first, simple buyer and seller journeys.
- Package limits: private 5 listings/1 user; basic 15/2; advanced 30/5; premium 50/10.
- Buyer decides suitability; no buyer scoring. Seller declarations remain distinct from independently verified facts. Asking prices are not sale prices.
- Browser/device acceptance, production deployment, live integrations and real iPhone Safari remain outstanding until actually tested.

## Source baseline and recovery
- Restored archive: AutoMarket_v4_9_33_workspace.zip. SHA-256: b7b9c7b842c433afc0dbfc7009c940e4a10d12ca646ab0bf9cea096c77b767a1.
- Baseline Git HEAD: 5b2e3fa (clean).
- Previous claims for versions v4.9.34–v4.9.43 are retained as conversational history only, not verified implementation.
