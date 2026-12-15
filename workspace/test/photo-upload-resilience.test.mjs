import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

test('photo upload continues after an individual image fails', () => {
  const start = html.indexOf('async function uploadPhotoFiles(');
  const end = html.indexOf('function esc(s)', start);
  assert.ok(start >= 0 && end > start, 'photo upload function is present');
  const source = html.slice(start, end);
  assert.match(source, /const failures=\[\]/);
  assert.match(source, /failures\.push\(\{file,name:file\.name/);
  assert.match(source, /continue;/);
  assert.doesNotMatch(source, /failed=true;break/);
});

test('photo upload reports successful and failed files without claiming full success', () => {
  const start = html.indexOf('async function uploadPhotoFiles(');
  const end = html.indexOf('function esc(s)', start);
  const source = html.slice(start, end);
  assert.match(source, /הועלו \$\{uploaded\} מתוך \$\{eligible\.length\} תמונות/);
  assert.match(source, /\$\{names\}/);
  assert.match(source, /כל \$\{uploaded\} התמונות הועלו בהצלחה/);
});

test('photo upload still enforces supported MIME types, non-empty files and 5MB limit', () => {
  const start = html.indexOf('async function uploadPhotoFiles(');
  const end = html.indexOf('function esc(s)', start);
  const source = html.slice(start, end);
  assert.match(source, /image\/jpeg/);
  assert.match(source, /image\/png/);
  assert.match(source, /image\/webp/);
  assert.match(source, /file\.size>0/);
  assert.match(source, /file\.size<=5\*1024\*1024/);
  assert.match(source, /\.slice\(0,6\)/);
});

test('failed photo uploads remain available for an immediate retry without reselecting files', () => {
  assert.match(html, /const failedListingPhotoUploads=new Map\(\)/);
  assert.match(html, /failedListingPhotoUploads\.set\(String\(id\),failures\.map\(item=>item\.file\)\)/);
  assert.match(html, /window\.retryFailedListingPhotos=async/);
  assert.match(html, /ניסיון חוזר לתמונות שנכשלו/);
  assert.match(html, /uploadPhotoFiles\(id,pending,status\)/);
});

test('successful retry clears the in-memory failed-photo queue', () => {
  assert.match(html, /else\{failedListingPhotoUploads\.delete\(String\(id\)\);\}/);
  assert.match(html, /if\(!pending\.length\|\|!status\)return 0/);
});
