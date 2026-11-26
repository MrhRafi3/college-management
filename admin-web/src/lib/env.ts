import { z } from 'zod';

const DEV_TEST_DEFAULT_API_BASE_URL = 'http://localhost:3001/api/v1';
const DEV_TEST_DEFAULT_SESSION_SECRET = 'dev-only-saic-admin-session-secret-do-not-use-in-prod';

const productionEnvSchema = z.object({
  API_BASE_URL: z.url(),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must be at least 32 characters'),
  COOKIE_SECURE: z.enum(['true', 'false']).optional(),
});

const nonProdEnvSchema = z.object({
  API_BASE_URL: z.url().default(DEV_TEST_DEFAULT_API_BASE_URL),
  SESSION_SECRET: z
    .string()
    .min(32, 'SESSION_SECRET must be at least 32 characters')
    .default(DEV_TEST_DEFAULT_SESSION_SECRET),
  COOKIE_SECURE: z.enum(['true', 'false']).optional(),
});

export interface ServerEnv {
  API_BASE_URL: string;
  SESSION_SECRET: string;
  COOKIE_SECURE?: 'true' | 'false';
}

export function getServerEnv(): ServerEnv {
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    return {
      API_BASE_URL: process.env.API_BASE_URL || DEV_TEST_DEFAULT_API_BASE_URL,
      SESSION_SECRET:
        process.env.SESSION_SECRET || '__build_phase_placeholder_secret_not_used_at_runtime__',
      COOKIE_SECURE: process.env.COOKIE_SECURE === 'true' ? 'true' : 'false',
    };
  }

  const raw = {
    API_BASE_URL: process.env.API_BASE_URL || undefined,
    SESSION_SECRET: process.env.SESSION_SECRET || undefined,
    COOKIE_SECURE: process.env.COOKIE_SECURE || undefined,
  };

  const schema = process.env.NODE_ENV === 'production' ? productionEnvSchema : nonProdEnvSchema;
  const parsed = schema.safeParse(raw);

  if (!parsed.success) {
    throw new Error(`Admin Web environment validation failed:\n${z.prettifyError(parsed.error)}`);
  }

  return parsed.data;
}
