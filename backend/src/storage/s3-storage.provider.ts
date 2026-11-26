import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Readable } from 'node:stream';
import { storageConfig } from '../config/storage.config.js';
import type {
  PutObjectInput,
  SignedReadOptions,
  StorageProvider,
  StoredObjectMeta,
} from './storage.interface.js';

@Injectable()
export class S3StorageProvider implements StorageProvider {
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly defaultTtlSeconds: number;

  constructor(
    @Inject(storageConfig.KEY)
    config: ConfigType<typeof storageConfig>,
  ) {
    this.bucket = config.s3.bucket;
    this.defaultTtlSeconds = config.signedUrlTtlSeconds;
    this.client = new S3Client({
      region: config.s3.region,
      endpoint: config.s3.endpoint,
      forcePathStyle: Boolean(config.s3.endpoint),
      credentials:
        config.s3.accessKeyId && config.s3.secretAccessKey
          ? {
              accessKeyId: config.s3.accessKeyId,
              secretAccessKey: config.s3.secretAccessKey,
            }
          : undefined,
    });
  }

  async putObject(input: PutObjectInput): Promise<StoredObjectMeta> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: input.key,
        Body: input.body,
        ContentType: input.contentType,
        ContentLength: input.sizeBytes,
        Metadata: input.metadata,
      }),
    );

    return {
      key: input.key,
      contentType: input.contentType,
      sizeBytes: input.sizeBytes,
      lastModifiedUtc: new Date().toISOString(),
    };
  }

  async getSignedReadUrl(key: string, options?: SignedReadOptions): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ResponseContentDisposition:
        options?.disposition === 'inline' ? 'inline' : 'attachment',
    });
    return getSignedUrl(this.client, command, {
      expiresIn: options?.ttlSeconds ?? this.defaultTtlSeconds,
    });
  }

  async openReadStream(key: string): Promise<Readable> {
    const res = await this.client.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );

    if (!res.Body) {
      throw new NotFoundException('Requested storage object was not found');
    }
    if (res.Body instanceof Readable) {
      return res.Body;
    }
    if (typeof (res.Body as { transformToWebStream?: () => unknown }).transformToWebStream === 'function') {
      const webStream = (res.Body as { transformToWebStream: () => ReadableStream<Uint8Array> }).transformToWebStream();
      return Readable.fromWeb(webStream as never);
    }
    throw new NotFoundException('Unsupported S3 response body stream');
  }

  async deleteObject(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
  }

  async headObject(key: string): Promise<StoredObjectMeta | null> {
    try {
      const res = await this.client.send(
        new HeadObjectCommand({
          Bucket: this.bucket,
          Key: key,
        }),
      );
      return {
        key,
        contentType: res.ContentType ?? 'application/octet-stream',
        sizeBytes: res.ContentLength ?? 0,
        lastModifiedUtc: res.LastModified?.toISOString(),
      };
    } catch {
      return null;
    }
  }
}
