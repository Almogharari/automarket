import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

test('production preflight accepts secure configuration on writable persistent paths', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'automarket-preflight-'));
  try {
    const result = spawnSync(process.execPath, ['scripts/production-preflight.mjs'], {
      cwd: new URL('..', import.meta.url),
      encoding: 'utf8',
      env: {
        ...process.env,
        NODE_ENV: 'production',
        ADMIN_TOKEN: 'a'.repeat(48),
        PORT: '8787',
        AUTOMARKET_DB: join(temp, 'db', 'automarket.sqlite'),
        AUTOMARKET_UPLOAD_DIR: join(temp, 'uploads')
      }
    });
    assert.equal(result.status, 0, result.stderr + result.stdout);
    assert.match(result.stdout, /PASS production environment preflight/);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});

test('production preflight blocks missing secrets and ephemeral relative storage paths', () => {
  const result = spawnSync(process.execPath, ['scripts/production-preflight.mjs'], {
    cwd: new URL('..', import.meta.url),
    encoding: 'utf8',
    env: { ...process.env, NODE_ENV: 'production', ADMIN_TOKEN: 'replace-with-secret', AUTOMARKET_DB: './data/app.sqlite', AUTOMARKET_UPLOAD_DIR: './data/uploads' }
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /ADMIN_TOKEN must be a unique random secret/);
  assert.match(result.stderr, /AUTOMARKET_DB must be an absolute path/);
  assert.match(result.stderr, /AUTOMARKET_UPLOAD_DIR must be an absolute path/);
});
