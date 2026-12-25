import { createHash, createHmac } from 'node:crypto';
import { lstat, readdir, readFile } from 'node:fs/promises';
import { basename, join, sep, resolve } from 'node:path';

const awsEncode = value => encodeURIComponent(value).replace(/[!'()*]/g, char => '%' + char.charCodeAt(0).toString(16).toUpperCase());
const sha256 = value => createHash('sha256').update(value).digest('hex');
const hmac = (key, value) => createHmac('sha256', key).update(value).digest();

function normalizePrefix(value) {
  const prefix = String(value || '').replace(/^\/+|\/+$/g, '');
  if (!prefix) return '';
  const parts = prefix.split('/');
  if (parts.some(part => !part || part === '.' || part === '..' || part.includes('\\'))) {
    throw new Error('AUTOMARKET_OFFSITE_PREFIX contains an unsafe path segment.');
  }
  return parts.join('/');
}

function readConfig(env) {
  const activationFields = [
    env.AUTOMARKET_OFFSITE_ENDPOINT,
    env.AUTOMARKET_OFFSITE_BUCKET,
    env.AUTOMARKET_OFFSITE_ACCESS_KEY_ID,
    env.AUTOMARKET_OFFSITE_SECRET_ACCESS_KEY,
    env.AUTOMARKET_OFFSITE_SESSION_TOKEN
  ];
  if (!activationFields.some(value => String(value || '').trim())) return null;

  const bucket = String(env.AUTOMARKET_OFFSITE_BUCKET || '').trim();
  const accessKey = String(env.AUTOMARKET_OFFSITE_ACCESS_KEY_ID || '').trim();
  const secretKey = String(env.AUTOMARKET_OFFSITE_SECRET_ACCESS_KEY || '');
  if (!bucket || !accessKey || !secretKey) {
    throw new Error('Off-site S3 configuration is incomplete; set bucket, access key ID and secret access key together.');
  }
  if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket) || bucket.includes('..')) {
    throw new Error('AUTOMARKET_OFFSITE_BUCKET is not a valid S3 bucket name.');
  }
  const region = String(env.AUTOMARKET_OFFSITE_REGION || 'us-east-1').trim();
  if (!/^[a-z0-9-]{1,64}$/.test(region)) throw new Error('AUTOMARKET_OFFSITE_REGION is invalid.');
  const endpoint = new URL(String(env.AUTOMARKET_OFFSITE_ENDPOINT || ('https://s3.' + region + '.amazonaws.com')));
  const localHttp = endpoint.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname);
  if (endpoint.protocol !== 'https:' && !localHttp) throw new Error('Off-site object storage must use HTTPS.');
  if (endpoint.username || endpoint.password || endpoint.search || endpoint.hash) {
    throw new Error('AUTOMARKET_OFFSITE_ENDPOINT must not contain credentials, query parameters or a fragment.');
  }
  if (endpoint.pathname.split('/').some(part => part === '..')) throw new Error('AUTOMARKET_OFFSITE_ENDPOINT contains an unsafe path.');
  return {
    bucket,
    accessKey,
    secretKey,
    sessionToken: String(env.AUTOMARKET_OFFSITE_SESSION_TOKEN || ''),
    region,
    endpoint,
    prefix: normalizePrefix(env.AUTOMARKET_OFFSITE_PREFIX || 'automarket-backups')
  };
}

async function collectFiles(directory, prefix = '') {
  const found = [];
  const entries = await readdir(directory, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const absolute = join(directory, entry.name);
    const info = await lstat(absolute);
    if (info.isSymbolicLink()) throw new Error('Symbolic links are not allowed in off-site snapshots: ' + (prefix ? prefix + '/' : '') + entry.name);
    const rel = prefix ? prefix + '/' + entry.name : entry.name;
    if (rel.split('/').some(part => !part || part === '.' || part === '..' || part.includes('\\\\'))) throw new Error('Unsafe path in off-site snapshot: ' + rel);
    if (info.isDirectory()) found.push(...await collectFiles(absolute, rel));
    else if (info.isFile()) found.push({ absolute, relativePath: rel.split(sep).join('/') });
    else throw new Error('Unsupported file type in off-site snapshot: ' + rel);
  }
  return found;
}

function signedHeaders(config, url, payload, now = new Date()) {
  const payloadHash = sha256(payload);
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const headers = [
    'host:' + url.host,
    'x-amz-content-sha256:' + payloadHash,
    'x-amz-date:' + amzDate
  ];
  const signedNames = ['host', 'x-amz-content-sha256', 'x-amz-date'];
  if (config.sessionToken) {
    headers.push('x-amz-security-token:' + config.sessionToken);
    signedNames.push('x-amz-security-token');
  }
  const canonicalHeaders = headers.join('\n') + '\n';
  const signedHeadersValue = signedNames.join(';');
  const canonicalRequest = ['PUT', url.pathname, '', canonicalHeaders, signedHeadersValue, payloadHash].join('\n');
  const scope = dateStamp + '/' + config.region + '/s3/aws4_request';
  const stringToSign = 'AWS4-HMAC-SHA256\n' + amzDate + '\n' + scope + '\n' + sha256(canonicalRequest);
  const dateKey = hmac(Buffer.from('AWS4' + config.secretKey, 'utf8'), dateStamp);
  const regionKey = hmac(dateKey, config.region);
  const serviceKey = hmac(regionKey, 's3');
  const signingKey = hmac(serviceKey, 'aws4_request');
  const signature = hmac(signingKey, stringToSign).toString('hex');
  const authorization = 'AWS4-HMAC-SHA256 Credential=' + config.accessKey + '/' + scope + ', SignedHeaders=' + signedHeadersValue + ', Signature=' + signature;
  const result = {
    authorization,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate
  };
  if (config.sessionToken) result['x-amz-security-token'] = config.sessionToken;
  return result;
}

function objectUrl(config, key) {
  const url = new URL(config.endpoint);
  const base = url.pathname.replace(/\/+$/g, '');
  const segments = [config.bucket, ...key.split('/')].map(awsEncode);
  url.pathname = base + '/' + segments.join('/');
  url.search = '';
  url.hash = '';
  return url;
}

/**
 * Upload an already encrypted snapshot to S3-compatible object storage.
 * The manifest is uploaded last, so its presence marks a complete snapshot.
 * Bucket lifecycle/retention must be configured at the storage provider.
 */
export async function uploadSnapshotToS3(snapshotDirectory, { env = process.env, fetchImpl = fetch } = {}) {
  const config = readConfig(env);
  if (!config) return null;

  const snapshot = resolve(snapshotDirectory);
  const snapshotName = basename(snapshot);
  if (!snapshotName.startsWith('automarket-data-')) throw new Error('Snapshot directory name is invalid.');
  const snapshotInfo = await lstat(snapshot);
  if (!snapshotInfo.isDirectory() || snapshotInfo.isSymbolicLink()) throw new Error('Off-site snapshot must be a real directory, not a symlink.');
  const files = await collectFiles(snapshot);
  const manifest = files.find(file => file.relativePath === 'manifest.json');
  if (!manifest) throw new Error('Off-site snapshot is missing manifest.json.');
  const ordered = [...files.filter(file => file !== manifest), manifest];
  let filesUploaded = 0;
  let manifestKey = '';

  for (const file of ordered) {
    const payload = await readFile(file.absolute);
    const objectPath = [config.prefix, snapshotName, file.relativePath].filter(Boolean).join('/');
    const url = objectUrl(config, objectPath);
    const headers = signedHeaders(config, url, payload);
    let response;
    try {
      response = await fetchImpl(url, {
        method: 'PUT',
        headers,
        body: payload,
        signal: AbortSignal.timeout(60_000)
      });
    } catch (error) {
      throw new Error('Could not upload off-site object ' + objectPath + ': ' + error.message);
    }
    if (!response.ok) throw new Error('Off-site object upload failed for ' + objectPath + ' (HTTP ' + response.status + '); provider response body suppressed.');
    filesUploaded += 1;
    if (file === manifest) manifestKey = objectPath;
  }
  return { bucket: config.bucket, snapshotName, manifestKey, filesUploaded };
}
