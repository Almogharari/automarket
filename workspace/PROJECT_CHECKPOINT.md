# AutoMarket — תוכנית עבודה פעילה

הרשימה שומרת גם את המשימות שהושלמו ומציגה אותן בקו חוצה. המשימות הפתוחות מופיעות ללא סימון.

## משימות שהושלמו
- ~~מניעת הצטרפות בעל עסק לצוות של עסק אחר — חשבון עסקי אינו יכול לקבל הזמנת צוות לעסק אחר; ההזמנה נשארת לא ממומשת ולא נוצר שיוך חדש.~~
- ~~מניעת ניפוח צפיות במודעות עסקיות — ביקורים של בעל העסק או משתמשי צוות במודעות העסק אינם נספרים כצפיות חיצוניות; נוספה בדיקת HTTP שמוודאת שאין כתיבת נתון צפייה.~~
- ~~מניעת ניפוח צפיות במודעות עסקיות — ביקורים של בעל העסק או משתמשי צוות במודעות העסק אינם נספרים כצפיות חיצוניות; נוספה בדיקת HTTP שמוודאת שאין כתיבת נתון צפייה.~~
- ~~בדיקות מוכנות מובייל סטטיות — נבדקו viewport, RTL, נקודת שבירה למסכים צרים, safe-area ל־iPhone, touch-action והתאמות reduced-motion. בדיקת מכשיר iPhone/Safari אמיתי נשארת פתוחה.~~
- ~~בדיקות מוכנות מובייל סטטיות — נבדקו viewport, RTL, נקודת שבירה למסכים צרים, safe-area ל־iPhone, touch-action והתאמות reduced-motion. בדיקת מכשיר iPhone/Safari אמיתי נשארת פתוחה.~~
- ~~הגבלת ניהול חבילה לחשבון בעל העסק — משתמשי צוות (מנהל ואיש מכירות) אינם יכולים לצפות בפרטי חבילה או ליצור/לקרוא בקשות שינוי חבילה מהחשבון האישי שלהם; בעל העסק שומר על גישה.~~
- ~~הגבלת ניהול חבילה לחשבון בעל העסק — משתמשי צוות (מנהל ואיש מכירות) אינם יכולים לצפות בפרטי חבילה או ליצור/לקרוא בקשות שינוי חבילה מהחשבון האישי שלהם; בעל העסק שומר על גישה.~~
- ~~הגבלת ניהול חבילה לחשבון בעל העסק — משתמשי צוות (מנהל ואיש מכירות) אינם יכולים לצפות בפרטי חבילה או ליצור/לקרוא בקשות שינוי חבילה מהחשבון האישי שלהם; בעל העסק שומר על גישה.~~
- ~~צמצום חשיפת מידע ב־API צוות — משתמש מכירות מקבל רק את פרטי החברות הבסיסיים של עצמו; לא מוחזרים מדדי עובדים, מספר פניות משויכות או נתוני מכסת משתמשים.~~
- ~~צמצום חשיפת מידע ב־API צוות — משתמש מכירות מקבל רק את פרטי החברות הבסיסיים של עצמו; לא מוחזרים נתוני מכסת משתמשים, הזמנות צוות או מדדי עובדים. בעלים ומנהלים שומרים על נתוני ניהול נדרשים, ללא מדדי ביצוע עובדים.~~
- ~~הגבלת קצב העלאת תמונות — 30 ניסיונות לכל עסק וכתובת IP בחלון של 15 דקות; ניסיון נוסף נדחה ב־429 ללא יצירת קובץ או רשומת תמונה נוספת.~~
- ~~הקשחת מרוץ העלאת תמונות מול פרסום מודעה — סטטוס המודעה נבדק מחדש בתוך הטרנזקציה לאחר קבלת הקובץ; תמונה שנוספה במקביל לפרסום מחזירה את המודעה לבדיקה.~~
- ~~הקשחת קלט לפעולות bulk של מודעות — בקשות עם מזהי מודעות לא תקינים נדחות בשלמותן, בלי לעדכן מודעות תקינות שנשלחו באותה בקשה.~~
- ~~בדיקת פרטיות פניות ושיוך פניות לצוות — בעל עסק רואה רק פניות לעסק שלו; משתמש מכירות רואה רק פניות ששויכו אליו; פעולות bulk בין עסקים נדחות ללא שינוי חלקי; משתמש מכירות אינו רשאי לעדכן בקבוצה או לייצא את כל הפניות.~~
- ~~בדיקת בידוד בקשות bulk של מודעות — בקשה הכוללת מודעות משני עסקים נדחית בשלמותה, בלי שינוי חלקי במחיר או בסטטוס.~~
- ~~הקשחת בדיקת Origin נגד CSRF — בדיקת מקור הבקשה הועברה לראש נתיב הטיפול, לפני כל פעולת שינוי; נוספו בדיקות ליצירה/קבלה/ביטול הזמנות, הסרת משתמש ועדכון פרופיל.~~
- ~~בדיקות בידוד והרשאות להתראות — משתמש אחר אינו יכול לסמן התראה של חשבון אחר כנקראה, ומשתמש אנונימי אינו יכול לבצע פעולה זו.~~
- ~~בדיקות הרשאות ניהול צוות — משתמשי מכירות אינם יכולים לנהל הזמנות צוות; מנהל אינו יכול להסיר מנהל מקביל; פעולות ביטול הזמנה והסרת חבר מוגבלות לעסק הנכון, והבעלים שומר על סמכות הניהול.~~

## משימות שהושלמו
- ~~מניעת הצטרפות בעל עסק לצוות של עסק אחר — חשבון עסקי אינו יכול לקבל הזמנת צוות לעסק אחר; ההזמנה נשארת לא ממומשת ולא נוצר שיוך חדש.~~
- ~~מניעת ניפוח צפיות במודעות עסקיות — ביקורים של בעל העסק או משתמשי צוות במודעות העסק אינם נספרים כצפיות חיצוניות.~~
- ~~בדיקות מוכנות מובייל סטטיות — viewport, RTL, breakpoint צר, safe-area, touch-action ו־reduced-motion; בדיקת iPhone/Safari אמיתית עדיין פתוחה.~~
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

## משימות פתוחות
1. **בדיקות קבלה מלאות לקונה ולמוכר** — מעבר מקצה לקצה על פרסום רכב, חיפוש, יצירת קשר, ניהול מודעות וזרימות חשבון.
2. **בדיקות iPhone ו־Safari במכשיר אמיתי** — אימות תצוגה, RTL, טפסים, תפריטים, העלאת תמונות והתנהגות במכשירים ניידים.
3. **הקשחת אבטחה והרשאות** — המשך ביקורת הרשאות לפי משתמש ועסק, בידוד מידע, אימות קלט ומניעת גישה לא מורשית ב־API.
4. **הכנה לפריסה וחיבור שירותים חיצוניים** — הגדרות production, משתני סביבה, ניטור, דוא"ל/התראות ושירותים חיצוניים נדרשים; הפעלה רק לאחר בדיקות.

## מצב מאומת אחרון
- גרסת מוצר 4.9.67 — שינויי מניעת המרת חבר צוות לבעל עסק הועלו; GitHub Actions עדיין בבדיקה.
- גרסת מוצר: **4.9.67**.
- GitHub Actions #213: **215 בדיקות עברו, 0 נכשלו, 0 דולגו**; doctor, בדיקת ממשק ורציפות עברו.
- גיבוי #213 אומת: ZIP, SHA-256, תקינות ארכיון ושחזור נקי.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-213-e3f417c.
- SHA-256: `8ffab1b1c13410f4b41142e02debb2392474f4625ba22d9d8f4a8da66e7f49c6`.
- GitHub Actions #210: **215 בדיקות עברו, 0 נכשלו, 0 דולגו**; doctor, בדיקת ממשק ורציפות עברו.
- גיבוי #210 אומת: ZIP, SHA-256, תקינות ארכיון ושחזור נקי.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-210-aab585f.
- SHA-256: `f7a66e96f0933b3d217cb23ad8550584aaa95a86fc856de989b6fe7722443666`.
- GitHub Actions #203: **214 בדיקות עברו, 0 נכשלו, 0 דולגו**; doctor, בדיקת ממשק ורציפות עברו.
- גיבוי #203 אומת: ZIP, SHA-256, תקינות ארכיון ושחזור נקי.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-203-ae7e209.
- SHA-256: `a08e45f6a0d9253b232c0468c7405dfa3fa68f0d25d2721e0c2983576483b245`.
- GitHub Actions #200: **214 בדיקות עברו, 0 נכשלו, 0 דולגו**; doctor, בדיקת ממשק ורציפות עברו.
- גיבוי #200 אומת: ZIP, SHA-256, תקינות ארכיון ושחזור נקי.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-200-87dd833.
- SHA-256: `f3cc91b256154c613fce48c11ef05a0a4372bf93fa684b1f670087b13d501cc3`.
- GitHub Actions #197: **214 בדיקות עברו, 0 נכשלו, 0 דולגו**; doctor, בדיקת ממשק ובדיקת רציפות עברו.
- גיבוי #197 אומת: ZIP, SHA-256, תקינות ארכיון ושחזור נקי.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-197-06d1693.
- SHA-256: `1770da12b3737f06826d23d28724a8eb9d282f48e1f5d7ea7569b1a86ea5e35b`.
- GitHub Actions #193: **213 בדיקות עברו, 0 נכשלו, 0 דולגו**; בדיקות doctor, ממשק ורציפות עברו.
- גיבוי #193 אומת: ZIP, SHA-256, תקינות ארכיון ושחזור נקי.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-193-1218b2d.
- גרסת מוצר: **4.9.60**.
- GitHub Actions #178: **208 בדיקות עברו, 0 נכשלו, 0 דולגו**; בדיקות doctor, ממשק, רציפות וגרסת מוצר עברו.
- גיבוי מאומת: ZIP, SHA-256, תקינות ארכיון ושחזור נקי.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-177-e3909d9.
- הורחב כיסוי אבטחת ניהול הצוות: בידוד הזמנות וחברים בין עסקים, הרשאות sales, היררכיית admin ובעלים.
- בדיקות iPhone/Safari אמיתיות, פריסה וייצור עדיין לא בוצעו.
- GitHub Actions #179: **210 בדיקות עברו, 0 נכשלו, 0 דולגו**; בדיקות אבטחת Origin, ממשק, רציפות וגרסת מוצר עברו.
- GitHub Actions #191: **212 בדיקות עברו, 0 נכשלו, 0 דולגו**; בדיקות doctor, ממשק, רציפות וגרסת מוצר עברו. גיבוי ZIP, SHA-256, תקינות ארכיון ושחזור נקי אומתו.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-191-f9c8331.
- GitHub Actions #183: **212 בדיקות עברו, 0 נכשלו**; בדיקות doctor, ממשק, רציפות וגרסת מוצר עברו.
- גיבוי #183 אומת: ZIP תקין, SHA-256 ושחזור נקי; Release: https://github.com/Almogharari/automarket/releases/tag/backup-183-8dddbbc.
- GitHub Actions #180: **הצליח** — עדכון המסמכים נשמר וגובה; ZIP, SHA-256, תקינות ארכיון ושחזור נקי אומתו.
- Release: https://github.com/Almogharari/automarket/releases/tag/backup-180-5c63fce.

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
