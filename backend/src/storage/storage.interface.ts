import type { Readable } from 'node:stream';

export const STORAGE_PROVIDER = Symbol('STORAGE_PROVIDER');

export type StorageCategory =
  | 'college_id'
  | 'assignment_submission'
  | 'study_resource'
  | 'notice_attachment';

export interface PutObjectInput {
  key: string;
  body: Buffer;
  contentType: string;
  sizeBytes: number;
  metadata?: Record<string, string>;
}

export interface StoredObjectMeta {
  key: string;
  contentType: string;
  sizeBytes: number;
  lastModifiedUtc?: string;
}

export interface SignedReadOptions {
  ttlSeconds?: number;
  purpose?: string;
  disposition?: 'attachment' | 'inline';
}

export interface StorageProvider {
  putObject(input: PutObjectInput): Promise<StoredObjectMeta>;
  getSignedReadUrl(key: string, options?: SignedReadOptions): Promise<string>;
  openReadStream(key: string): Promise<Readable>;
  deleteObject(key: string): Promise<void>;
  headObject(key: string): Promise<StoredObjectMeta | null>;
}
