import { access, constants, mkdir, open, unlink } from 'node:fs/promises';
import { dirname, isAbsolute, resolve } from 'node:path';

const errors = [];
const warnings = [];
const nodeMajor = Number(process.versions.node.split('.')[0]);
if (nodeMajor < 22) errors.push(`Node.js 22+ required; found ${process.versions.node}`);
if (process.env.NODE_ENV !== 'production') errors.push('NODE_ENV must be production');
const token = process.env.ADMIN_TOKEN || '';
if (token.length < 32 || /replace-with|change-me|example|password/i.test(token)) {
  errors.push('ADMIN_TOKEN must be a unique random secret of at least 32 characters');
}
const port = Number(process.env.PORT || 8787);
if (!Number.isInteger(port) || port < 1 || port > 65535) errors.push('PORT must be an integer from 1 to 65535');
const dbPath = process.env.AUTOMARKET_DB || '';
const uploadPath = process.env.AUTOMARKET_UPLOAD_DIR || '';
if (!dbPath || !isAbsolute(dbPath)) errors.push('AUTOMARKET_DB must be an absolute path on persistent storage');
if (!uploadPath || !isAbsolute(uploadPath)) errors.push('AUTOMARKET_UPLOAD_DIR must be an absolute path on persistent storage');
if (dbPath && uploadPath && resolve(dbPath) === resolve(uploadPath)) errors.push('Database file and upload directory must be different paths');

async function writableDirectory(path, label) {
  if (!path || !isAbsolute(path)) return;
  const directory = label === 'SQLite database' ? dirname(resolve(path)) : resolve(path);
  try {
    await mkdir(directory, { recursive: true });
    await access(directory, constants.W_OK);
    const probe = await open(resolve(directory, `.automarket-preflight-${process.pid}`), 'wx');
    await probe.close();
    await unlink(resolve(directory, `.automarket-preflight-${process.pid}`));
  } catch (error) {
    errors.push(`${label} directory is not writable: ${error.message}`);
  }
}
await writableDirectory(dbPath, 'SQLite database');
await writableDirectory(uploadPath, 'Photo upload');

warnings.push('Configure HTTPS at the hosting platform or reverse proxy; production session cookies use Secure.');
warnings.push('Confirm both SQLite and upload paths are mounted on durable storage and included in operational backups.');
warnings.push('Billing and outbound email/SMS providers are not connected; do not advertise paid checkout or delivery until integrated.');
for (const message of errors) console.error(`FAIL ${message}`);
for (const message of warnings) console.warn(`WARN ${message}`);
if (!errors.length) console.log('PASS production environment preflight');
console.log(`Production preflight: ${errors.length} blocking issue(s), ${warnings.length} operational warning(s).`);
if (errors.length) process.exitCode = 1;
