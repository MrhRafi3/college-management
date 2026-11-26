import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { validateEnv } from '../config/env.validation.js';
import { AccountStatus } from '../generated/prisma/client.js';
import { PermissionsGuard } from './guards/permissions.guard.js';
import { VerifiedStudentGuard } from './guards/verified-student.guard.js';
import { JwtTokenService } from './jwt-token.service.js';

function createSecurityConfig() {
  return {
    passwordHashAlgorithm: 'argon2id' as const,
    jwtAccessSecret: 'unit-test-jwt-access-secret-minimum-32-chars',
    jwtRefreshSecret: 'unit-test-jwt-refresh-secret-minimum-32-chars',
    accessTokenTtl: '15m',
    accessTokenTtlSeconds: 900,
    refreshTokenTtl: '14d',
    refreshTokenTtlSeconds: 14 * 86400,
    adminIdleTimeoutHours: 8,
    adminMaxSessionHours: 24,
    otpChannel: 'email' as const,
    smsDriver: 'console' as const,
    demoLoginEnabled: false,
  };
}

describe('Phase 2 Auth & RBAC Unit Security', () => {
  it('JwtTokenService signs, verifies, and rejects tampered or expired HS256 tokens', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-26T12:00:00.000Z'));

    try {
      const jwtService = new JwtTokenService(createSecurityConfig());
      const token = jwtService.signAccessToken({
        userId: 'user-1',
        email: 'student@saic.edu.example',
        tokenVersion: 1,
      });

      const claims = jwtService.verifyAccessToken(token);
      expect(claims.sub).toBe('user-1');
      expect(claims.tv).toBe(1);
      expect(claims.exp - claims.iat).toBe(900);

      const tampered = `${token.slice(0, -3)}xxx`;
      expect(() => jwtService.verifyAccessToken(tampered)).toThrow(UnauthorizedException);

      vi.advanceTimersByTime(901_000);
      expect(() => jwtService.verifyAccessToken(token)).toThrow(UnauthorizedException);
    } finally {
      vi.useRealTimers();
    }
  });

  it('validateEnv rejects insecure placeholder or duplicate JWT secrets in production', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/saic_campus_dev',
        STORAGE_SIGNING_SECRET: 'replace-with-32-plus-char-random-secret',
        JWT_ACCESS_SECRET: 'real-production-access-secret-32-chars-min',
        JWT_REFRESH_SECRET: 'real-production-refresh-secret-32-chars-min',
      }),
    ).toThrow(/STORAGE_SIGNING_SECRET/);

    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/saic_campus_dev',
        STORAGE_SIGNING_SECRET: 'real-production-storage-secret-32-chars-min',
        JWT_ACCESS_SECRET: 'identical-production-secret-32-chars-min',
        JWT_REFRESH_SECRET: 'identical-production-secret-32-chars-min',
      }),
    ).toThrow(/JWT_REFRESH_SECRET/);
  });

  it('PermissionsGuard and VerifiedStudentGuard enforce explicit permissions and Verified status', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['student.verify']),
    } as unknown as Reflector;
    const permGuard = new PermissionsGuard(reflector);

    const denyCtx = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({
          user: {
            id: 's1',
            roles: ['STUDENT'],
            permissions: ['student.profile.read'],
            accountStatus: AccountStatus.VERIFIED,
          },
        }),
      }),
    } as unknown as ExecutionContext;
    expect(() => permGuard.canActivate(denyCtx)).toThrow(ForbiddenException);

    const studentGuard = new VerifiedStudentGuard();
    const pendingStudentCtx = {
      switchToHttp: () => ({
        getRequest: () => ({
          user: {
            id: 's1',
            roles: ['STUDENT'],
            permissions: ['student.profile.read'],
            accountStatus: AccountStatus.PENDING_VERIFICATION,
          },
        }),
      }),
    } as unknown as ExecutionContext;
    expect(() => studentGuard.canActivate(pendingStudentCtx)).toThrow(ForbiddenException);

    const verifiedStudentCtx = {
      switchToHttp: () => ({
        getRequest: () => ({
          user: {
            id: 's1',
            roles: ['STUDENT'],
            permissions: ['student.profile.read'],
            accountStatus: AccountStatus.VERIFIED,
          },
        }),
      }),
    } as unknown as ExecutionContext;
    expect(studentGuard.canActivate(verifiedStudentCtx)).toBe(true);
  });
});
