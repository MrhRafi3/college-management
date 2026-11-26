import { registerAs } from '@nestjs/config';

const DEV_TEST_FALLBACK_JWT_ACCESS_SECRET =
  'dev-only-saic-jwt-access-secret-do-not-use-in-prod-32c';
const DEV_TEST_FALLBACK_JWT_REFRESH_SECRET =
  'dev-only-saic-jwt-refresh-secret-do-not-use-in-prod-32c';

export interface SecurityConfig {
  passwordHashAlgorithm: 'argon2id';
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  accessTokenTtl: string;
  accessTokenTtlSeconds: number;
  refreshTokenTtl: string;
  refreshTokenTtlSeconds: number;
  adminIdleTimeoutHours: number;
  adminMaxSessionHours: number;
  otpChannel: 'email';
  smsDriver: 'console' | 'disabled';
  demoLoginEnabled: boolean;
}

export function parseDurationToSeconds(raw: string, fallbackSeconds: number): number {
  const match = /^(\d+)([smhd])$/i.exec(raw.trim());
  if (!match) return fallbackSeconds;
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  switch (unit) {
    case 's':
      return amount;
    case 'm':
      return amount * 60;
    case 'h':
      return amount * 3600;
    case 'd':
      return amount * 86400;
    default:
      return fallbackSeconds;
  }
}

export const securityConfig = registerAs('security', (): SecurityConfig => {
  const accessTokenTtl = process.env.JWT_ACCESS_TTL ?? '15m';
  const refreshTokenTtl = process.env.JWT_REFRESH_TTL ?? '14d';

  return {
    passwordHashAlgorithm: 'argon2id',
    jwtAccessSecret: process.env.JWT_ACCESS_SECRET ?? DEV_TEST_FALLBACK_JWT_ACCESS_SECRET,
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET ?? DEV_TEST_FALLBACK_JWT_REFRESH_SECRET,
    accessTokenTtl,
    accessTokenTtlSeconds: parseDurationToSeconds(accessTokenTtl, 900),
    refreshTokenTtl,
    refreshTokenTtlSeconds: parseDurationToSeconds(refreshTokenTtl, 14 * 86400),
    adminIdleTimeoutHours: 8,
    adminMaxSessionHours: 24,
    otpChannel: 'email',
    smsDriver: process.env.OTP_SMS_DRIVER === 'disabled' ? 'disabled' : 'console',
    demoLoginEnabled:
      process.env.NODE_ENV === 'development' && process.env.DEMO_LOGIN_ENABLED === 'true',
  };
});
