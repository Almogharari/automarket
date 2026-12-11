import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x => x[1]);
if (!scripts.length) throw new Error('No inline JavaScript found');
for (const [i, source] of scripts.entries()) new vm.Script(source, { filename: `inline-${i + 1}.js` });
const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(x => x[1]).filter(id => !id.includes('${'));
const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
if (duplicates.length) throw new Error(`Duplicate HTML IDs: ${[...new Set(duplicates)].join(', ')}`);
for (const required of ['id=\"photoViewer\"', 'id=\"filterMaxOwners\"', 'id=\"filterWithPhotos\"', 'function selectDetailImage', 'function openPhotoViewer', 'function stepDetailImage', 'detail-completeness-track', 'photoSwipeArea.addEventListener', 'function renderCarCard', 'טסט עד:', 'המוכר דיווח על פגמים:', 'היקף פרטים', 'empty-state', 'card-favorite', 'v3.13 interaction polish', 'v3.14 finishing', 'function syncSearchUrl', 'id="shareSearch"', 'listingRequestSequence', 'toastRegion', 'recentSection', 'function renderRecentlyViewed', 'function restoreCompareSelection', 'function buyerQuestionsForListing', 'window.prepareBuyerQuestions', 'buyerChecklistHtml', 'automarket.compare.v1', 'automarket.recent.v1', 'compare-best', 'window.uploadNewListingPhotos', 'postPublishActions', 'favorite-target-price', 'favorite-next-action', 'id="mySentInquiries"', 'הפניות ששלחתי', '/api/me/sent-inquiries', 'buyer-favorite-summary', 'פעולות שהגיע מועדן', 'במשא ומתן', 'seller-analytics', 'צפיות מצטברות', '/api/listing-views', 'תיבת הפניות שלך', 'lead-status', 'lead-note', 'api/me/inquiries/', 'lead-log-contact', 'תיעוד שיחה שבוצעה', 'תיעוד WhatsApp שנשלח', '/contact-log', 'פתיחת WhatsApp', 'saveNotificationPreference', 'מרכז התראות', 'רכבים חדשים לפי חיפושים שמורים', 'פניות חדשות למודעות שלי', 'restoreListingDraft', 'clearListingDraft', 'listingLivePreview', 'listingCompleteness', 'descriptionCounter', 'automarket.listingDraft.v2', 'id=\"listingPhotos\"', 'previewListingPhotos', 'uploadPhotoFiles']) {
  if (!html.includes(required)) throw new Error(`Missing required UI feature: ${required}`);
}
console.log(`UI check passed: ${scripts.length} inline script(s), ${ids.length} unique IDs, gallery, seller tools, local draft restore, live listing preview and photo-first publishing present.`);
