import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  IDLE_TIMEOUT_MS,
  MAX_SESSION_MS,
  assertSameOrigin,
  buildSessionCookieOptions,
  sealSession,
  unsealSession,
} from './session-cookie';

const TEST_SECRET = 'test-admin-web-session-secret-32-chars-minimum';

describe('BFF Session Cookie Security', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.resetModules();
  });

  it('seals and unseals AES-256-GCM session payload and rejects tampered cookies', () => {
    const now = 1_795_700_000_000;
    const sealed = sealSession(
      {
        accessToken: 'access.jwt.token',
        refreshToken: 'refresh.jwt.token',
        sessionStartedAt: now,
        lastActivityAt: now,
      },
      TEST_SECRET,
    );

    expect(sealed.length).toBeLessThan(4096);
    expect(unsealSession(sealed, TEST_SECRET, now + 1_000)).toEqual({
      accessToken: 'access.jwt.token',
      refreshToken: 'refresh.jwt.token',
      sessionStartedAt: now,
      lastActivityAt: now,
    });

    const tampered = `${sealed.slice(0, -4)}XXXX`;
    expect(unsealSession(tampered, TEST_SECRET, now + 1_000)).toBeNull();
    expect(
      unsealSession(sealed, 'wrong-secret-at-least-32-characters-long', now + 1_000),
    ).toBeNull();
  });

  it('enforces 8-hour idle timeout and 24-hour max session lifetime', () => {
    const startedAt = 1_795_700_000_000;
    const sealedIdle = sealSession(
      {
        accessToken: 'a',
        refreshToken: 'r',
        sessionStartedAt: startedAt,
        lastActivityAt: startedAt,
      },
      TEST_SECRET,
    );

    expect(unsealSession(sealedIdle, TEST_SECRET, startedAt + IDLE_TIMEOUT_MS)).not.toBeNull();
    expect(unsealSession(sealedIdle, TEST_SECRET, startedAt + IDLE_TIMEOUT_MS + 1)).toBeNull();

    const sealedNearMax = sealSession(
      {
        accessToken: 'a',
        refreshToken: 'r',
        sessionStartedAt: startedAt,
        lastActivityAt: startedAt + MAX_SESSION_MS - 1_000,
      },
      TEST_SECRET,
    );

    expect(unsealSession(sealedNearMax, TEST_SECRET, startedAt + MAX_SESSION_MS)).not.toBeNull();
    expect(unsealSession(sealedNearMax, TEST_SECRET, startedAt + MAX_SESSION_MS + 1)).toBeNull();
  });

  it('toggles cookie secure flag cleanly for Safari http://localhost vs HTTPS', () => {
    expect(buildSessionCookieOptions('http:', 'false')).toMatchObject({
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: false,
    });

    expect(buildSessionCookieOptions('https:', 'false')).toMatchObject({
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
    });

    expect(buildSessionCookieOptions('http:', 'true')).toMatchObject({
      secure: true,
    });
  });

  it('assertSameOrigin blocks cross-origin and headerless mutating requests', () => {
    expect(
      assertSameOrigin(new Request('http://localhost:3000/api/auth/login', { method: 'GET' })),
    ).toBe(true);

    expect(
      assertSameOrigin(
        new Request('http://localhost:3000/api/auth/login', {
          method: 'POST',
          headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
        }),
      ),
    ).toBe(true);

    expect(
      assertSameOrigin(
        new Request('http://localhost:3000/api/auth/login', {
          method: 'POST',
          headers: { host: 'localhost:3000', referer: 'http://localhost:3000/login' },
        }),
      ),
    ).toBe(true);

    expect(
      assertSameOrigin(
        new Request('http://localhost:3000/api/auth/login', {
          method: 'POST',
          headers: { host: 'localhost:3000', origin: 'https://evil.example' },
        }),
      ),
    ).toBe(false);

    expect(
      assertSameOrigin(
        new Request('http://localhost:3000/api/auth/login', {
          method: 'POST',
          headers: { host: 'localhost:3000' },
        }),
      ),
    ).toBe(false);
  });

  it('evaluates getServerEnv lazily at runtime while remaining build-safe on import', async () => {
    vi.resetModules();
    vi.stubEnv('NODE_ENV', 'production');
    delete process.env.SESSION_SECRET;
    delete process.env.API_BASE_URL;
    delete process.env.NEXT_PHASE;

    const envMod = await import('./env');
    const cookieMod = await import('./session-cookie');
    expect(cookieMod.SESSION_COOKIE_NAME).toBe('saic_admin_session');

    process.env.NEXT_PHASE = 'phase-production-build';
    const buildEnv = envMod.getServerEnv();
    expect(buildEnv.API_BASE_URL).toContain('http://');
    expect(buildEnv.SESSION_SECRET.length).toBeGreaterThanOrEqual(32);

    delete process.env.NEXT_PHASE;
    expect(() => envMod.getServerEnv()).toThrow(/Admin Web environment validation failed/);

    process.env.API_BASE_URL = 'https://api.saic.edu.bd/api/v1';
    process.env.SESSION_SECRET = 'short';
    expect(() => envMod.getServerEnv()).toThrow(/SESSION_SECRET/);

    process.env.SESSION_SECRET = TEST_SECRET;
    expect(envMod.getServerEnv()).toMatchObject({
      API_BASE_URL: 'https://api.saic.edu.bd/api/v1',
      SESSION_SECRET: TEST_SECRET,
    });
  });
});
