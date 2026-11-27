import { z } from 'zod';

const DEV_TEST_FALLBACK_SIGNING_SECRET = 'dev-only-saic-storage-signing-secret-do-not-use-in-prod';
const DEV_TEST_FALLBACK_JWT_ACCESS_SECRET =
  'dev-only-saic-jwt-access-secret-do-not-use-in-prod-32c';
const DEV_TEST_FALLBACK_JWT_REFRESH_SECRET =
  'dev-only-saic-jwt-refresh-secret-do-not-use-in-prod-32c';

const INSECURE_PLACEHOLDER_PREFIXES = ['replace-with-', 'dev-only-', 'changeme'];

function isInsecurePlaceholder(value: string): boolean {
  const lower = value.toLowerCase();
  return INSECURE_PLACEHOLDER_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

const rawEnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    SKIP_DB_CONNECT: z.enum(['true', 'false']).optional(),
    DATABASE_URL: z.string().trim().optional(),
    TEST_DATABASE_URL: z.string().trim().optional(),
    CORS_ORIGINS: z.string().trim().default('http://localhost:3000'),
    STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
    STORAGE_LOCAL_ROOT: z.string().trim().min(1).default('../storage'),
    STORAGE_SIGNING_SECRET: z.string().optional(),
    STORAGE_SIGNED_URL_TTL_SECONDS: z.coerce.number().int().min(10).max(3600).default(300),
    STORAGE_MAX_COLLEGE_ID_BYTES: z.coerce
      .number()
      .int()
      .positive()
      .default(5 * 1024 * 1024),
    STORAGE_MAX_RESOURCE_BYTES: z.coerce
      .number()
      .int()
      .positive()
      .default(25 * 1024 * 1024),
    S3_ENDPOINT: z.string().trim().optional(),
    S3_REGION: z.string().trim().default('auto'),
    S3_BUCKET: z.string().trim().optional(),
    S3_ACCESS_KEY_ID: z.string().trim().optional(),
    S3_SECRET_ACCESS_KEY: z.string().trim().optional(),
    JWT_ACCESS_SECRET: z.string().optional(),
    JWT_REFRESH_SECRET: z.string().optional(),
    JWT_ACCESS_TTL: z.string().trim().min(1).default('15m'),
    JWT_REFRESH_TTL: z.string().trim().min(1).default('14d'),
    OTP_SMS_DRIVER: z.enum(['console', 'disabled']).default('console'),
    DEMO_LOGIN_ENABLED: z.enum(['true', 'false']).default('false'),
    FCM_PROJECT_ID: z.string().trim().optional(),
    FCM_CLIENT_EMAIL: z.string().trim().optional(),
    FCM_PRIVATE_KEY: z.string().optional(),
    NOTIFICATION_EMAIL_DRIVER: z.enum(['console', 'disabled']).default('console'),
    NOTIFICATION_SMS_DRIVER: z.enum(['console', 'disabled']).default('disabled'),
  })
  .superRefine((data, ctx) => {
    if (data.SKIP_DB_CONNECT !== 'true') {
      if (!data.DATABASE_URL || data.DATABASE_URL.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['DATABASE_URL'],
          message: 'DATABASE_URL is required unless SKIP_DB_CONNECT=true',
        });
      } else if (!z.url().safeParse(data.DATABASE_URL).success) {
        ctx.addIssue({
          code: 'custom',
          path: ['DATABASE_URL'],
          message: 'DATABASE_URL must be a valid URL',
        });
      }
    }

    const secretFields = [
      ['STORAGE_SIGNING_SECRET', data.STORAGE_SIGNING_SECRET],
      ['JWT_ACCESS_SECRET', data.JWT_ACCESS_SECRET],
      ['JWT_REFRESH_SECRET', data.JWT_REFRESH_SECRET],
    ] as const;

    for (const [field, value] of secretFields) {
      if (data.NODE_ENV === 'production') {
        if (!value || value.length < 32 || isInsecurePlaceholder(value)) {
          ctx.addIssue({
            code: 'custom',
            path: [field],
            message: `${field} must be a non-placeholder secret of at least 32 characters in production`,
          });
        }
      } else if (value && value.length < 32) {
        ctx.addIssue({
          code: 'custom',
          path: [field],
          message: `${field} must be at least 32 characters when provided`,
        });
      }
    }

    if (
      data.JWT_ACCESS_SECRET &&
      data.JWT_REFRESH_SECRET &&
      data.JWT_ACCESS_SECRET === data.JWT_REFRESH_SECRET
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_REFRESH_SECRET'],
        message: 'JWT_REFRESH_SECRET must be distinct from JWT_ACCESS_SECRET',
      });
    }

    if (data.S3_ENDPOINT && data.S3_ENDPOINT.length > 0) {
      if (!z.url().safeParse(data.S3_ENDPOINT).success) {
        ctx.addIssue({
          code: 'custom',
          path: ['S3_ENDPOINT'],
          message: 'S3_ENDPOINT must be a valid URL when provided',
        });
      }
    }

    if (data.STORAGE_DRIVER === 's3') {
      const requiredS3Fields = [
        ['S3_BUCKET', data.S3_BUCKET],
        ['S3_ACCESS_KEY_ID', data.S3_ACCESS_KEY_ID],
        ['S3_SECRET_ACCESS_KEY', data.S3_SECRET_ACCESS_KEY],
      ] as const;

      for (const [field, value] of requiredS3Fields) {
        if (!value || value.length === 0) {
          ctx.addIssue({
            code: 'custom',
            path: [field],
            message: `${field} is required when STORAGE_DRIVER=s3`,
          });
        }
      }
    }
  });

export type ValidatedEnv = Omit<
  z.infer<typeof rawEnvSchema>,
  'STORAGE_SIGNING_SECRET' | 'JWT_ACCESS_SECRET' | 'JWT_REFRESH_SECRET'
> & {
  STORAGE_SIGNING_SECRET: string;
  JWT_ACCESS_SECRET: string;
  JWT_REFRESH_SECRET: string;
};

export function validateEnv(config: Record<string, unknown>): ValidatedEnv {
  const parsed = rawEnvSchema.safeParse(config);
  if (!parsed.success) {
    throw new Error(`Environment validation failed:\n${z.prettifyError(parsed.error)}`);
  }

  const resolved: ValidatedEnv = {
    ...parsed.data,
    STORAGE_SIGNING_SECRET: parsed.data.STORAGE_SIGNING_SECRET ?? DEV_TEST_FALLBACK_SIGNING_SECRET,
    JWT_ACCESS_SECRET: parsed.data.JWT_ACCESS_SECRET ?? DEV_TEST_FALLBACK_JWT_ACCESS_SECRET,
    JWT_REFRESH_SECRET: parsed.data.JWT_REFRESH_SECRET ?? DEV_TEST_FALLBACK_JWT_REFRESH_SECRET,
  };

  // Warn when insecure development fallback secrets or placeholders are active in non-production.
  // This surfaces misconfigured staging environments (NODE_ENV=development but
  // deployed externally) before they serve real traffic with known weak secrets.
  // Never print actual secret values.
  if (parsed.data.NODE_ENV !== 'production') {
    const insecureFields: string[] = [];
    if (
      !parsed.data.STORAGE_SIGNING_SECRET ||
      isInsecurePlaceholder(parsed.data.STORAGE_SIGNING_SECRET)
    ) {
      insecureFields.push('STORAGE_SIGNING_SECRET');
    }
    if (!parsed.data.JWT_ACCESS_SECRET || isInsecurePlaceholder(parsed.data.JWT_ACCESS_SECRET)) {
      insecureFields.push('JWT_ACCESS_SECRET');
    }
    if (!parsed.data.JWT_REFRESH_SECRET || isInsecurePlaceholder(parsed.data.JWT_REFRESH_SECRET)) {
      insecureFields.push('JWT_REFRESH_SECRET');
    }

    if (insecureFields.length > 0) {
      // eslint-disable-next-line no-console
      console.warn(
        `[env] WARNING: The following secrets are unset or using insecure development ` +
          `placeholder/fallback values: ${insecureFields.join(', ')}. ` +
          `Set explicit secrets in your .env file for staging and production environments.`,
      );
    }
  }

  return resolved;
}
