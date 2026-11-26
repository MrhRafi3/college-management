import fs from 'node:fs';
import path from 'node:path';
import { registerAs } from '@nestjs/config';

const DEV_TEST_FALLBACK_SIGNING_SECRET = 'dev-only-saic-storage-signing-secret-do-not-use-in-prod';

function resolveBackendRoot(): string {
  let cursor = import.meta.dirname;
  for (let i = 0; i < 6; i += 1) {
    if (fs.existsSync(path.join(cursor, 'package.json'))) {
      return cursor;
    }
    const parent = path.dirname(cursor);
    if (parent === cursor) break;
    cursor = parent;
  }
  return process.cwd();
}

export function resolveStorageLocalRoot(configuredPath?: string): string {
  const raw = configuredPath?.trim() || '../storage';
  if (path.isAbsolute(raw)) {
    return path.resolve(raw);
  }
  return path.resolve(resolveBackendRoot(), raw);
}

export interface StorageConfig {
  driver: 'local' | 's3';
  localRoot: string;
  signingSecret: string;
  signedUrlTtlSeconds: number;
  limits: {
    college_id: number;
    assignment_submission: number;
    study_resource: number;
    notice_attachment: number;
  };
  s3: {
    endpoint?: string;
    region: string;
    bucket: string;
    accessKeyId: string;
    secretAccessKey: string;
  };
}

export const storageConfig = registerAs('storage', (): StorageConfig => {
  const maxCollegeIdBytes = Number(process.env.STORAGE_MAX_COLLEGE_ID_BYTES ?? 5 * 1024 * 1024);
  const maxResourceBytes = Number(process.env.STORAGE_MAX_RESOURCE_BYTES ?? 25 * 1024 * 1024);

  return {
    driver: process.env.STORAGE_DRIVER === 's3' ? 's3' : 'local',
    localRoot: resolveStorageLocalRoot(process.env.STORAGE_LOCAL_ROOT),
    signingSecret: process.env.STORAGE_SIGNING_SECRET ?? DEV_TEST_FALLBACK_SIGNING_SECRET,
    signedUrlTtlSeconds: Number(process.env.STORAGE_SIGNED_URL_TTL_SECONDS ?? 300),
    limits: {
      college_id: maxCollegeIdBytes,
      assignment_submission: maxResourceBytes,
      study_resource: maxResourceBytes,
      notice_attachment: maxResourceBytes,
    },
    s3: {
      endpoint: process.env.S3_ENDPOINT?.trim() || undefined,
      region: process.env.S3_REGION?.trim() || 'auto',
      bucket: process.env.S3_BUCKET?.trim() || '',
      accessKeyId: process.env.S3_ACCESS_KEY_ID?.trim() || '',
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY?.trim() || '',
    },
  };
});
