import { Inject, Injectable, NotFoundException, Optional } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import type { Readable } from 'node:stream';
import { resolveStorageLocalRoot, storageConfig } from '../config/storage.config.js';
import type {
  PutObjectInput,
  SignedReadOptions,
  StorageProvider,
  StoredObjectMeta,
} from './storage.interface.js';
import { resolveContainedPath, signStorageToken } from './storage-token.util.js';

const MIME_BY_EXTENSION: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

interface SidecarMetadata {
  contentType: string;
  sizeBytes: number;
}

@Injectable()
export class LocalDiskStorageProvider implements StorageProvider {
  private readonly rootDir: string;
  private readonly signingSecret: string;
  private readonly defaultTtlSeconds: number;

  constructor(
    @Optional()
    @Inject(storageConfig.KEY)
    config?: ConfigType<typeof storageConfig>,
  ) {
    this.rootDir = config?.localRoot ?? resolveStorageLocalRoot(process.env.STORAGE_LOCAL_ROOT);
    this.signingSecret =
      config?.signingSecret ??
      process.env.STORAGE_SIGNING_SECRET ??
      'dev-only-saic-storage-signing-secret-do-not-use-in-prod';
    this.defaultTtlSeconds = config?.signedUrlTtlSeconds ?? 300;
  }

  async putObject(input: PutObjectInput): Promise<StoredObjectMeta> {
    const filePath = resolveContainedPath(this.rootDir, input.key);
    await fsp.mkdir(path.dirname(filePath), { recursive: true });
    await fsp.writeFile(filePath, input.body);

    const sidecar: SidecarMetadata = {
      contentType: input.contentType,
      sizeBytes: input.body.length,
    };
    await fsp.writeFile(`${filePath}.meta.json`, JSON.stringify(sidecar), 'utf8');

    const stat = await fsp.stat(filePath);
    return {
      key: input.key,
      contentType: input.contentType,
      sizeBytes: stat.size,
      lastModifiedUtc: stat.mtime.toISOString(),
    };
  }

  async getSignedReadUrl(key: string, options?: SignedReadOptions): Promise<string> {
    resolveContainedPath(this.rootDir, key);
    const ttlSeconds = options?.ttlSeconds ?? this.defaultTtlSeconds;
    const purpose = options?.purpose ?? 'download';
    const { exp, sig } = signStorageToken(key, ttlSeconds, this.signingSecret, purpose);

    const params = new URLSearchParams({
      key,
      exp: String(exp),
      purpose,
      sig,
    });
    if (options?.disposition) {
      params.set('disposition', options.disposition);
    }

    return `/api/v1/storage/download?${params.toString()}`;
  }

  async openReadStream(key: string): Promise<Readable> {
    const filePath = resolveContainedPath(this.rootDir, key);
    try {
      await fsp.access(filePath, fs.constants.R_OK);
    } catch {
      throw new NotFoundException('Requested storage object was not found');
    }
    return fs.createReadStream(filePath);
  }

  async deleteObject(key: string): Promise<void> {
    const filePath = resolveContainedPath(this.rootDir, key);
    await fsp.rm(filePath, { force: true });
    await fsp.rm(`${filePath}.meta.json`, { force: true });
  }

  async headObject(key: string): Promise<StoredObjectMeta | null> {
    const filePath = resolveContainedPath(this.rootDir, key);
    try {
      const stat = await fsp.stat(filePath);
      let contentType =
        MIME_BY_EXTENSION[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream';
      try {
        const rawMeta = await fsp.readFile(`${filePath}.meta.json`, 'utf8');
        const parsed = JSON.parse(rawMeta) as Partial<SidecarMetadata>;
        if (typeof parsed.contentType === 'string' && parsed.contentType.length > 0) {
          contentType = parsed.contentType;
        }
      } catch {
        // Fallback to extension-derived content type if sidecar is absent.
      }
      return {
        key,
        contentType,
        sizeBytes: stat.size,
        lastModifiedUtc: stat.mtime.toISOString(),
      };
    } catch {
      return null;
    }
  }
}
