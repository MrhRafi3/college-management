import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { PayloadTooLargeException, UnsupportedMediaTypeException } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { FileValidationService } from './file-validation.service.js';
import { LocalDiskStorageProvider } from './local-disk-storage.provider.js';
import {
  generateObjectKey,
  resolveContainedPath,
  signStorageToken,
  verifyStorageToken,
} from './storage-token.util.js';

// Minimal valid 1x1 PNG bytes (magic header + IHDR + IDAT + IEND)
const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex',
);
const VALID_PDF_BUFFER = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n');
const VALID_ZIP_WITH_OOXML = Buffer.concat([
  Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00]),
  Buffer.from('[Content_Types].xml', 'utf8'),
]);
const PLAIN_ZIP_BUFFER = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00]);
const PE_MZ_SPOOF = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);

describe('Private Storage Security & Guardrails', () => {
  let tempRoot: string;
  let storageProvider: LocalDiskStorageProvider;
  const validator = new FileValidationService();
  const secret = 'test-signing-secret-must-be-at-least-32-chars';

  beforeAll(async () => {
    tempRoot = await fsp.mkdtemp(path.join(os.tmpdir(), 'saic-storage-unit-'));
    storageProvider = new LocalDiskStorageProvider({
      driver: 'local',
      localRoot: tempRoot,
      signingSecret: secret,
      signedUrlTtlSeconds: 300,
      limits: {
        college_id: 5 * 1024 * 1024,
        assignment_submission: 25 * 1024 * 1024,
        study_resource: 25 * 1024 * 1024,
        notice_attachment: 25 * 1024 * 1024,
      },
      s3: {
        region: 'auto',
        bucket: '',
        accessKeyId: '',
        secretAccessKey: '',
      },
    });
  });

  afterAll(async () => {
    if (tempRoot) {
      await fsp.rm(tempRoot, { recursive: true, force: true });
    }
  });

  it('FileValidationService accepts valid images/PDF/OOXML and rejects spoofed or oversized files', async () => {
    const pngRes = await validator.validateBuffer({
      category: 'college_id',
      buffer: VALID_PNG_BUFFER,
      originalFilename: 'id.png',
    });
    expect(pngRes).toMatchObject({ mimeType: 'image/png', extension: 'png' });

    const oversizedCollegeId = Buffer.concat([
      VALID_PNG_BUFFER,
      Buffer.alloc(5 * 1024 * 1024 + 1 - VALID_PNG_BUFFER.length),
    ]);
    await expect(
      validator.validateBuffer({
        category: 'college_id',
        buffer: oversizedCollegeId,
        originalFilename: 'huge.png',
      }),
    ).rejects.toBeInstanceOf(PayloadTooLargeException);

    const pdfRes = await validator.validateBuffer({
      category: 'study_resource',
      buffer: VALID_PDF_BUFFER,
      originalFilename: 'notes.pdf',
    });
    expect(pdfRes).toMatchObject({ mimeType: 'application/pdf', extension: 'pdf' });

    const docxRes = await validator.validateBuffer({
      category: 'assignment_submission',
      buffer: VALID_ZIP_WITH_OOXML,
      originalFilename: 'report.docx',
    });
    expect(docxRes.extension).toBe('docx');

    const oversizedResource = Buffer.concat([
      VALID_PDF_BUFFER,
      Buffer.alloc(25 * 1024 * 1024 + 1 - VALID_PDF_BUFFER.length),
    ]);
    await expect(
      validator.validateBuffer({
        category: 'study_resource',
        buffer: oversizedResource,
        originalFilename: 'huge.pdf',
      }),
    ).rejects.toBeInstanceOf(PayloadTooLargeException);

    await expect(
      validator.validateBuffer({
        category: 'college_id',
        buffer: Buffer.from('not really a png', 'utf8'),
        originalFilename: 'fake.png',
      }),
    ).rejects.toBeInstanceOf(UnsupportedMediaTypeException);

    await expect(
      validator.validateBuffer({
        category: 'study_resource',
        buffer: PE_MZ_SPOOF,
        originalFilename: 'malware.pdf',
      }),
    ).rejects.toBeInstanceOf(UnsupportedMediaTypeException);

    await expect(
      validator.validateBuffer({
        category: 'study_resource',
        buffer: PLAIN_ZIP_BUFFER,
        originalFilename: 'archive.docx',
      }),
    ).rejects.toBeInstanceOf(UnsupportedMediaTypeException);
  });

  it('resolveContainedPath rejects traversal, absolute paths, null bytes, and sidecar files', () => {
    expect(() => resolveContainedPath(tempRoot, '../etc/passwd')).toThrow(
      'PATH_TRAVERSAL_REJECTED',
    );
    expect(() => resolveContainedPath(tempRoot, 'college_id/../../etc/passwd')).toThrow(
      'PATH_TRAVERSAL_REJECTED',
    );
    expect(() => resolveContainedPath(tempRoot, '/etc/passwd')).toThrow(
      'PATH_TRAVERSAL_REJECTED',
    );
    expect(() => resolveContainedPath(tempRoot, 'college_id/file\0.png')).toThrow(
      'PATH_TRAVERSAL_REJECTED',
    );
    expect(() => resolveContainedPath(tempRoot, 'college_id/2026/11/id.png.meta.json')).toThrow(
      'PATH_TRAVERSAL_REJECTED',
    );

    const safe = resolveContainedPath(tempRoot, 'college_id/2026/11/sample.png');
    expect(safe.startsWith(path.resolve(tempRoot) + path.sep)).toBe(true);
  });

  it('HMAC storage tokens verify within 300s TTL and reject expired or tampered inputs', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-26T12:00:00.000Z'));

    try {
      const key = 'college_id/2026/11/doc.png';
      const { exp, sig } = signStorageToken(key, 300, secret, 'download');
      expect(verifyStorageToken(key, exp, sig, secret, 'download')).toBe(true);
      expect(verifyStorageToken('college_id/2026/11/other.png', exp, sig, secret, 'download')).toBe(
        false,
      );
      expect(verifyStorageToken(key, exp, 'tampered', secret, 'download')).toBe(false);
      expect(verifyStorageToken(key, exp, sig, secret, 'preview')).toBe(false);

      vi.advanceTimersByTime(301_000);
      expect(verifyStorageToken(key, exp, sig, secret, 'download')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('LocalDiskStorageProvider round-trips putObject, headObject, stream read, signed URL, and deleteObject', async () => {
    const key = generateObjectKey('college_id', 'png');
    const meta = await storageProvider.putObject({
      key,
      body: VALID_PNG_BUFFER,
      contentType: 'image/png',
      sizeBytes: VALID_PNG_BUFFER.length,
    });

    expect(meta.key).toBe(key);
    expect(meta.sizeBytes).toBe(VALID_PNG_BUFFER.length);

    const head = await storageProvider.headObject(key);
    expect(head).toMatchObject({
      key,
      contentType: 'image/png',
      sizeBytes: VALID_PNG_BUFFER.length,
    });

    const signedUrl = await storageProvider.getSignedReadUrl(key);
    expect(signedUrl).toContain('/api/v1/storage/download?');
    expect(signedUrl).toContain('sig=');

    const stream = await storageProvider.openReadStream(key);
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    expect(Buffer.concat(chunks)).toEqual(VALID_PNG_BUFFER);

    await storageProvider.deleteObject(key);
    await expect(storageProvider.headObject(key)).resolves.toBeNull();
  });
});
