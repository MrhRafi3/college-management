import { UnauthorizedException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';

function makeUser(email: string, roleCode: string) {
  return {
    id: `user-${roleCode.toLowerCase()}`,
    email,
    fullName: `Demo ${roleCode}`,
    passwordHash: '$argon2id$v=19$m=19456,t=2,p=1$fake$hash',
    accountStatus: 'VERIFIED',
    tokenVersion: 0,
    isActive: true,
    userRoles: [
      {
        role: {
          code: roleCode,
          rolePermissions: [{ permission: { code: 'routine.read' } }],
        },
      },
    ],
    userPermissions: [],
  };
}

describe('AuthService local demo login mode', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalDemoFlag = process.env.DEMO_LOGIN_ENABLED;

  let prisma: {
    user: { findUnique: ReturnType<typeof vi.fn> };
    $transaction: ReturnType<typeof vi.fn>;
  };
  let passwordHasher: { verifyPassword: ReturnType<typeof vi.fn> };
  let jwtTokenService: {
    generateOpaqueToken: ReturnType<typeof vi.fn>;
    hashOpaqueToken: ReturnType<typeof vi.fn>;
    signAccessToken: ReturnType<typeof vi.fn>;
    refreshTokenTtlSeconds: number;
  };
  let auditService: { record: ReturnType<typeof vi.fn> };
  let authService: AuthService;

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: vi.fn(({ where }: { where: { email: string } }) => {
          if (where.email === 'admin@saic.local')
            return makeUser('admin@saic.local', 'SUPER_ADMIN');
          if (where.email === 'teacher@saic.local')
            return makeUser('teacher@saic.local', 'TEACHER');
          if (where.email === 'student@saic.local')
            return makeUser('student@saic.local', 'STUDENT');
          if (where.email === 'normal@saic.local') return makeUser('normal@saic.local', 'STUDENT');
          return null;
        }),
      },
      $transaction: vi.fn(async (cb: (tx: unknown) => Promise<void>) => {
        await cb({
          refreshSession: { create: vi.fn().mockResolvedValue({}) },
        });
      }),
    };

    passwordHasher = {
      verifyPassword: vi.fn().mockResolvedValue(false),
    };

    jwtTokenService = {
      generateOpaqueToken: vi.fn().mockReturnValue('opaque-refresh-token'),
      hashOpaqueToken: vi.fn().mockReturnValue('hashed-refresh-token'),
      signAccessToken: vi.fn().mockReturnValue('jwt-access-token'),
      refreshTokenTtlSeconds: 1209600,
    };

    auditService = {
      record: vi.fn().mockResolvedValue(undefined),
    };

    authService = new AuthService(
      prisma as never,
      passwordHasher as never,
      jwtTokenService as never,
      auditService as never,
    );
  });

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    process.env.DEMO_LOGIN_ENABLED = originalDemoFlag;
  });

  it('allows any non-empty password for the 3 demo accounts when NODE_ENV=development and DEMO_LOGIN_ENABLED=true', async () => {
    process.env.NODE_ENV = 'development';
    process.env.DEMO_LOGIN_ENABLED = 'true';

    const adminRes = await authService.login({ email: 'admin@saic.local', password: 'x' });
    expect(adminRes.user.roles).toEqual(['SUPER_ADMIN']);
    expect(adminRes.accessToken).toBe('jwt-access-token');

    const teacherRes = await authService.login({ email: 'teacher@saic.local', password: 'demo' });
    expect(teacherRes.user.roles).toEqual(['TEACHER']);

    const studentRes = await authService.login({ email: 'student@saic.local', password: '123' });
    expect(studentRes.user.roles).toEqual(['STUDENT']);

    expect(passwordHasher.verifyPassword).not.toHaveBeenCalled();
  });

  it('rejects unknown email, non-demo user with wrong password, and empty/whitespace passwords', async () => {
    process.env.NODE_ENV = 'development';
    process.env.DEMO_LOGIN_ENABLED = 'true';

    await expect(
      authService.login({ email: 'unknown@saic.local', password: 'any' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    await expect(
      authService.login({ email: 'normal@saic.local', password: 'wrong-password' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(passwordHasher.verifyPassword).toHaveBeenCalledTimes(1);

    await expect(
      authService.login({ email: 'admin@saic.local', password: '   ' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('requires real password verification when DEMO_LOGIN_ENABLED=false', async () => {
    process.env.NODE_ENV = 'development';
    process.env.DEMO_LOGIN_ENABLED = 'false';

    await expect(
      authService.login({ email: 'admin@saic.local', password: 'any' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(passwordHasher.verifyPassword).toHaveBeenCalledTimes(1);
  });

  it('never allows demo bypass when NODE_ENV=production even if DEMO_LOGIN_ENABLED=true', async () => {
    process.env.NODE_ENV = 'production';
    process.env.DEMO_LOGIN_ENABLED = 'true';

    await expect(
      authService.login({ email: 'student@saic.local', password: 'any' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(passwordHasher.verifyPassword).toHaveBeenCalledTimes(1);
  });
});
