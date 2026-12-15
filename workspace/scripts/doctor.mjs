import { access, constants, mkdir, open, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import process from 'node:process';

const results = [];
const pass = (label, detail = '') => results.push({ ok: true, label, detail });
const warn = (label, detail = '') => results.push({ ok: null, label, detail });
const fail = (label, detail = '') => results.push({ ok: false, label, detail });
const major = Number(process.versions.node.split('.')[0]);
if (major >= 22) pass('Node.js version', process.versions.node);
else fail('Node.js version', `Found ${process.versions.node}; version 22 or newer is required.`);
try { await import('node:sqlite'); pass('Built-in SQLite module'); }
catch { fail('Built-in SQLite module', 'This Node.js build does not expose node:sqlite. Install official Node.js 22+.'); }
try { await readFile('public/index.html'); pass('Frontend entry point'); }
catch { fail('Frontend entry point', 'public/index.html is missing. Run this command from the project root.'); }
try { await readFile('server.mjs'); pass('Server entry point'); }
catch { fail('Server entry point', 'server.mjs is missing. Run this command from the project root.'); }
try { await access('.env', constants.F_OK); pass('Environment file', '.env exists and was not modified.'); }
catch { warn('Environment file', 'No .env found. Run npm run setup to create it from .env.example.'); }
try {
  const env = await readFile('.env', 'utf8');
  const token = env.match(/^ADMIN_TOKEN=(.*)$/m)?.[1]?.trim();
  if (!token) warn('Admin token', 'ADMIN_TOKEN is empty; admin routes will remain unavailable.');
  else if (/replace-with|change-me|example/i.test(token)) warn('Admin token', 'Replace the example token with a unique secret before using admin routes.');
  else pass('Admin token configured');
} catch {}
try {
  const dbPath = process.env.AUTOMARKET_DB || './data/automarket.sqlite';
  const uploadPath = process.env.AUTOMARKET_UPLOAD_DIR || './data/uploads';
  await mkdir(dirname(resolve(dbPath)), { recursive: true });
  await mkdir(resolve(uploadPath), { recursive: true });
  const probe = resolve('data/.write-test');
  const handle = await open(probe, 'w'); await handle.close();
  const { unlink } = await import('node:fs/promises'); await unlink(probe);
  pass('Local storage folders', 'Database and upload directories are writable.');
} catch (error) { fail('Local storage folders', error.message); }
for (const item of results) console.log(`${item.ok === true ? 'PASS' : item.ok === false ? 'FAIL' : 'WARN'}  ${item.label}${item.detail ? ` — ${item.detail}` : ''}`);
const failed = results.some(x => x.ok === false);
console.log(`\nEnvironment check: ${results.filter(x => x.ok === true).length} passed, ${results.filter(x => x.ok === null).length} warnings, ${results.filter(x => x.ok === false).length} failed.`);
if (failed) process.exitCode = 1;
