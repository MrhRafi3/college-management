import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { STORAGE_PROVIDER, type StorageProvider } from '../src/storage/storage.interface.js';
import { generateObjectKey, signStorageToken } from '../src/storage/storage-token.util.js';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??= 'postgresql://postgres:postgres@localhost:5432/saic_campus_test';

const TEST_SIGNING_SECRET = 'e2e-storage-signing-secret-at-least-32-characters';
const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex',
);

describe('Storage Signed Download E2E', () => {
  let app: INestApplication;
  let storageProvider: StorageProvider;
  let tempRoot: string;
  let samplePngKey: string;
  let samplePdfKey: string;
  let prevStorageRoot: string | undefined;
  let prevSigningSecret: string | undefined;

  beforeAll(async () => {
    tempRoot = await fsp.mkdtemp(path.join(os.tmpdir(), 'saic-storage-e2e-'));
    prevStorageRoot = process.env.STORAGE_LOCAL_ROOT;
    prevSigningSecret = process.env.STORAGE_SIGNING_SECRET;
    process.env.STORAGE_LOCAL_ROOT = tempRoot;
    process.env.STORAGE_SIGNING_SECRET = TEST_SIGNING_SECRET;

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    storageProvider = app.get<StorageProvider>(STORAGE_PROVIDER);
    samplePngKey = generateObjectKey('college_id', 'png');
    await storageProvider.putObject({
      key: samplePngKey,
      body: VALID_PNG_BUFFER,
      contentType: 'image/png',
      sizeBytes: VALID_PNG_BUFFER.length,
    });

    samplePdfKey = generateObjectKey('study_resource', 'pdf');
    await storageProvider.putObject({
      key: samplePdfKey,
      body: Buffer.from('%PDF-1.7\n%%EOF\n'),
      contentType: 'application/pdf',
      sizeBytes: 15,
    });
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    if (tempRoot) {
      await fsp.rm(tempRoot, { recursive: true, force: true });
    }
    if (prevStorageRoot === undefined) {
      delete process.env.STORAGE_LOCAL_ROOT;
    } else {
      process.env.STORAGE_LOCAL_ROOT = prevStorageRoot;
    }
    if (prevSigningSecret === undefined) {
      delete process.env.STORAGE_SIGNING_SECRET;
    } else {
      process.env.STORAGE_SIGNING_SECRET = prevSigningSecret;
    }
  });

  it('Streams raw bytes on valid 300s HMAC signed URL with nosniff and private cache-control', async () => {
    const signedUrl = await storageProvider.getSignedReadUrl(samplePngKey);

    const response = await request(app.getHttpServer())
      .get(signedUrl)
      .buffer(true)
      .parse((res, cb) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      })
      .expect(200);

    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.headers['content-type']).toContain('image/png');
    expect(response.headers['content-disposition']).toMatch(/^attachment; filename="/);
    expect(Buffer.isBuffer(response.body)).toBe(true);
    expect(response.body).toEqual(VALID_PNG_BUFFER);
  });

  it('Allows inline disposition only for safe raster images and forces attachment for PDF', async () => {
    const pngInlineUrl = await storageProvider.getSignedReadUrl(samplePngKey, {
      disposition: 'inline',
    });
    const pngRes = await request(app.getHttpServer()).get(pngInlineUrl).expect(200);
    expect(pngRes.headers['content-disposition']).toMatch(/^inline; filename="/);

    const pdfInlineUrl = await storageProvider.getSignedReadUrl(samplePdfKey, {
      disposition: 'inline',
    });
    const pdfRes = await request(app.getHttpServer()).get(pdfInlineUrl).expect(200);
    expect(pdfRes.headers['content-disposition']).toMatch(/^attachment; filename="/);
  });

  it('Rejects forged HMAC signature with 403 error envelope', async () => {
    const exp = Math.floor(Date.now() / 1000) + 300;
    const response = await request(app.getHttpServer())
      .get('/api/v1/storage/download')
      .query({ key: samplePngKey, exp, sig: 'forged-signature' })
      .expect(403);

    expect(response.body).toMatchObject({
      success: false,
      error: {
        code: 'FORBIDDEN',
      },
    });
  });

  it('Rejects expired HMAC token with 403', async () => {
    const expiredExp = Math.floor(Date.now() / 1000) - 60;
    const { sig } = signStorageToken(samplePngKey, -60, TEST_SIGNING_SECRET, 'download');
    const response = await request(app.getHttpServer())
      .get('/api/v1/storage/download')
      .query({ key: samplePngKey, exp: expiredExp, sig })
      .expect(403);

    expect(response.body.success).toBe(false);
  });

  it('Rejects path traversal keys and serves no static /storage/ route', async () => {
    const exp = Math.floor(Date.now() / 1000) + 300;
    const traversalKey = '../../etc/passwd';
    const { sig } = signStorageToken(traversalKey, 300, TEST_SIGNING_SECRET, 'download');

    const traversalRes = await request(app.getHttpServer())
      .get('/api/v1/storage/download')
      .query({ key: traversalKey, exp, sig });
    expect([400, 403]).toContain(traversalRes.status);

    await request(app.getHttpServer()).get(`/storage/${samplePngKey}`).expect(404);
  });
});
