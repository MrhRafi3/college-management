import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { getServerEnv } from './env';

export const SESSION_COOKIE_NAME = 'saic_admin_session';
export const IDLE_TIMEOUT_MS = 8 * 3600 * 1000;
export const MAX_SESSION_MS = 24 * 3600 * 1000;

export interface SessionPayload {
  accessToken: string;
  refreshToken: string;
  sessionStartedAt: number;
  lastActivityAt: number;
}

function deriveKey(secret: string): Buffer {
  return createHash('sha256').update(secret, 'utf8').digest();
}

export function sealSession(payload: SessionPayload, secret: string): string {
  const key = deriveKey(secret);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const plaintext = Buffer.from(JSON.stringify(payload), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const sealed = `${iv.toString('base64url')}.${authTag.toString('base64url')}.${encrypted.toString('base64url')}`;
  if (sealed.length >= 4096) {
    throw new Error('SESSION_COOKIE_EXCEEDS_BROWSER_LIMIT');
  }
  return sealed;
}

export function unsealSession(
  token: string,
  secret: string,
  nowMs = Date.now(),
): SessionPayload | null {
  if (!token || !secret) {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  const [ivB64, tagB64, dataB64] = parts;
  if (!ivB64 || !tagB64 || !dataB64) {
    return null;
  }

  try {
    const iv = Buffer.from(ivB64, 'base64url');
    const authTag = Buffer.from(tagB64, 'base64url');
    const encrypted = Buffer.from(dataB64, 'base64url');

    if (iv.length !== 12 || authTag.length !== 16) {
      return null;
    }

    const decipher = createDecipheriv('aes-256-gcm', deriveKey(secret), iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString(
      'utf8',
    );
    const parsed = JSON.parse(decrypted) as Partial<SessionPayload>;

    if (
      typeof parsed.accessToken !== 'string' ||
      parsed.accessToken.length === 0 ||
      typeof parsed.refreshToken !== 'string' ||
      parsed.refreshToken.length === 0 ||
      typeof parsed.sessionStartedAt !== 'number' ||
      !Number.isFinite(parsed.sessionStartedAt) ||
      typeof parsed.lastActivityAt !== 'number' ||
      !Number.isFinite(parsed.lastActivityAt)
    ) {
      return null;
    }

    if (nowMs - parsed.sessionStartedAt > MAX_SESSION_MS) {
      return null;
    }
    if (nowMs - parsed.lastActivityAt > IDLE_TIMEOUT_MS) {
      return null;
    }

    return {
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken,
      sessionStartedAt: parsed.sessionStartedAt,
      lastActivityAt: parsed.lastActivityAt,
    };
  } catch {
    return null;
  }
}

export function buildSessionCookieOptions(requestProtocol: string, cookieSecureOverride?: string) {
  const normalizedProto = requestProtocol.replace(/:$/, '').toLowerCase();
  const secureSetting = cookieSecureOverride ?? getServerEnv().COOKIE_SECURE;

  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    secure: secureSetting === 'true' || normalizedProto === 'https',
    maxAge: Math.floor(MAX_SESSION_MS / 1000),
  };
}

export function assertSameOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD') {
    return true;
  }

  const host = request.headers.get('host')?.trim().toLowerCase();
  if (!host) {
    return false;
  }

  const origin = request.headers.get('origin');
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get('referer');
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  return false;
}
