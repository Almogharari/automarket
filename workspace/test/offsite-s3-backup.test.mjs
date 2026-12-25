import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { uploadSnapshotToS3 } from '../scripts/offsite-s3-backup.mjs';

let temp, server, endpoint, received;

before(async () => {
  temp = await mkdtemp(join(tmpdir(), 'automarket-offsite-s3-'));
  received = [];
  server = createServer((request, response) => {
    const chunks = [];
    request.on('data', chunk => chunks.push(chunk));
    request.on('end', () => {
      received.push({ method: request.method, url: request.url, headers: request.headers, body: Buffer.concat(chunks) });
      response.writeHead(200).end();
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  endpoint = `http://127.0.0.1:${server.address().port}/s3`;
});

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  if (temp) await rm(temp, { recursive: true, force: true });
});

function config(extra = {}) {
  return {
    AUTOMARKET_OFFSITE_ENDPOINT: endpoint,
    AUTOMARKET_OFFSITE_BUCKET: 'automarket-test-bucket',
    AUTOMARKET_OFFSITE_REGION: 'us-east-1',
    AUTOMARKET_OFFSITE_ACCESS_KEY_ID: 'TESTACCESSKEY',
    AUTOMARKET_OFFSITE_SECRET_ACCESS_KEY: 'test-secret-key-that-is-never-real',
    AUTOMARKET_OFFSITE_PREFIX: 'nightly/automarket',
    ...extra
  };
}

test('off-site upload sends encrypted snapshot objects and publishes manifest last', async () => {
  const snapshot = join(temp, 'automarket-data-2026-12-25T22-00-00-000Z-a1b2c3');
  await mkdir(join(snapshot, 'uploads'), { recursive: true });
  await writeFile(join(snapshot, 'database.sqlite.enc'), Buffer.from('encrypted-db'));
  await writeFile(join(snapshot, 'uploads', 'photo.jpg.enc'), Buffer.from('encrypted-photo'));
  await writeFile(join(snapshot, 'manifest.json'), JSON.stringify({ format: 'automarket-encrypted-data-backup-v1' }));
  received = [];

  const result = await uploadSnapshotToS3(snapshot, { env: config() });

  assert.equal(result.bucket, 'automarket-test-bucket');
  assert.equal(result.filesUploaded, 3);
  assert.equal(result.manifestKey, 'nightly/automarket/automarket-data-2026-12-25T22-00-00-000Z-a1b2c3/manifest.json');
  assert.equal(received.length, 3);
  assert.deepEqual(received.map(item => item.method), ['PUT', 'PUT', 'PUT']);
  assert.match(received[0].url, /database\.sqlite\.enc$/);
  assert.match(received[1].url, /uploads\/photo\.jpg\.enc$/);
  assert.match(received[2].url, /manifest\.json$/);
  for (const item of received) {
    assert.match(item.headers.authorization, /^AWS4-HMAC-SHA256 Credential=TESTACCESSKEY\//);
    assert.equal(item.headers['x-amz-content-sha256'], createHash('sha256').update(item.body).digest('hex'));
  }
  assert.equal(received[0].body.toString(), 'encrypted-db');
  assert.equal(received[2].body.toString(), JSON.stringify({ format: 'automarket-encrypted-data-backup-v1' }));
});

test('off-site upload is skipped when no storage credentials are configured', async () => {
  received = [];
  const result = await uploadSnapshotToS3('/snapshot-does-not-need-to-exist', { env: {} });
  assert.equal(result, null);
  assert.equal(received.length, 0);
});

test('partial off-site credentials fail closed before uploading', async () => {
  received = [];
  await assert.rejects(
    uploadSnapshotToS3('/snapshot-does-not-need-to-exist', { env: { AUTOMARKET_OFFSITE_BUCKET: 'automarket-test-bucket' } }),
    /configuration is incomplete/
  );
  assert.equal(received.length, 0);
});

test('remote object storage rejects plaintext HTTP endpoints', async () => {
  await assert.rejects(
    uploadSnapshotToS3('/snapshot-does-not-need-to-exist', { env: config({ AUTOMARKET_OFFSITE_ENDPOINT: 'http://storage.example.com' }) }),
    /must use HTTPS/
  );
});

test('off-site uploader rejects symbolic links before uploading any object', async () => {
  const snapshot = join(temp, 'automarket-data-2026-12-25T22-00-01-000Z-d4e5f6');
  await mkdir(snapshot, { recursive: true });
  await writeFile(join(snapshot, 'manifest.json'), '{}');
  await writeFile(join(temp, 'outside-secret'), 'do-not-upload');
  await symlink(join(temp, 'outside-secret'), join(snapshot, 'secret-link'));
  received = [];
  await assert.rejects(uploadSnapshotToS3(snapshot, { env: config() }), /Symbolic links are not allowed/);
  assert.equal(received.length, 0);
});
