import { access, copyFile, mkdir } from 'node:fs/promises';
import { constants } from 'node:fs';

const exists = async (path) => { try { await access(path, constants.F_OK); return true; } catch { return false; } };
await mkdir('data/uploads', { recursive: true });
if (!(await exists('.env'))) {
  await copyFile('.env.example', '.env');
  console.log('Created .env from .env.example. Set a unique ADMIN_TOKEN before exposing the server.');
} else {
  console.log('Existing .env preserved.');
}
console.log('AutoMarket local folders are ready.');
