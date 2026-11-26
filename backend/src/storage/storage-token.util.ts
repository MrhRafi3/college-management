import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import type { StorageCategory } from './storage.interface.js';

export function signStorageToken(
  key: string,
  ttlSeconds: number,
  secret: string,
  purpose = 'download',
): { exp: number; sig: string } {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${key}|${exp}|${purpose}`;
  const sig = createHmac('sha256', secret).update(payload).digest('base64url');
  return { exp, sig };
}

export function verifyStorageToken(
  key: string,
  exp: number,
  sig: string,
  secret: string,
  purpose = 'download',
): boolean {
  if (!key || !sig || !secret || !Number.isFinite(exp) || exp <= 0) {
    return false;
  }
  if (Math.floor(Date.now() / 1000) > exp) {
    return false;
  }
  const payload = `${key}|${exp}|${purpose}`;
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  const providedBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  return providedBuf.length === expectedBuf.length && timingSafeEqual(providedBuf, expectedBuf);
}

export function resolveContainedPath(rootDir: string, objectKey: string): string {
  if (
    !objectKey ||
    objectKey.includes('\0') ||
    objectKey.includes('\\') ||
    path.isAbsolute(objectKey) ||
    objectKey.startsWith('/') ||
    objectKey.endsWith('.meta.json')
  ) {
    throw new Error('PATH_TRAVERSAL_REJECTED');
  }

  const segments = objectKey.split('/');
  if (segments.some((seg) => seg === '' || seg === '.' || seg === '..')) {
    throw new Error('PATH_TRAVERSAL_REJECTED');
  }

  const base = path.resolve(rootDir);
  const resolved = path.resolve(base, ...segments);
  if (!resolved.startsWith(base + path.sep)) {
    throw new Error('PATH_TRAVERSAL_REJECTED');
  }

  return resolved;
}

export function generateObjectKey(
  category: StorageCategory,
  safeExtension: string,
  now = new Date(),
): string {
  const cleanExt = safeExtension.replace(/^\./, '').toLowerCase();
  if (!/^[a-z0-9]{1,10}$/.test(cleanExt)) {
    throw new Error('INVALID_OBJECT_EXTENSION');
  }
  const yyyy = String(now.getUTCFullYear());
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${category}/${yyyy}/${mm}/${randomUUID()}.${cleanExt}`;
}
