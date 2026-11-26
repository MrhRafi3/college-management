import {
  BadRequestException,
  Inject,
  Injectable,
  Optional,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { fileTypeFromBuffer } from 'file-type';
import path from 'node:path';
import { storageConfig } from '../config/storage.config.js';
import type { StorageCategory } from './storage.interface.js';

export interface ValidatedFileResult {
  mimeType: string;
  extension: string;
  sizeBytes: number;
}

const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const OOXML_MIME_BY_EXT: Record<string, string> = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

const OOXML_EXT_BY_MIME: Record<string, string> = {
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
};

const DEFAULT_LIMITS: Record<StorageCategory, number> = {
  college_id: 5 * 1024 * 1024,
  assignment_submission: 25 * 1024 * 1024,
  study_resource: 25 * 1024 * 1024,
  notice_attachment: 25 * 1024 * 1024,
};

const CONTENT_TYPES_MARKER = Buffer.from('[Content_Types].xml', 'utf8');

@Injectable()
export class FileValidationService {
  private readonly limits: Record<StorageCategory, number>;

  constructor(
    @Optional()
    @Inject(storageConfig.KEY)
    config?: ConfigType<typeof storageConfig>,
  ) {
    this.limits = config?.limits ?? DEFAULT_LIMITS;
  }

  async validateBuffer(input: {
    category: StorageCategory;
    buffer: Buffer;
    originalFilename?: string;
  }): Promise<ValidatedFileResult> {
    if (!input.buffer || input.buffer.length === 0) {
      throw new BadRequestException('Uploaded file must not be empty');
    }

    const maxBytes = this.limits[input.category];
    if (input.buffer.length > maxBytes) {
      throw new PayloadTooLargeException(
        `File size ${input.buffer.length} bytes exceeds ${maxBytes} byte limit for ${input.category}`,
      );
    }

    const detected = await fileTypeFromBuffer(input.buffer);
    if (!detected) {
      throw new UnsupportedMediaTypeException('Unable to verify file type from content bytes');
    }

    const originalExt = input.originalFilename
      ? path.extname(input.originalFilename).replace(/^\./, '').toLowerCase()
      : '';

    if (input.category === 'college_id') {
      if (!IMAGE_MIME_TYPES.has(detected.mime)) {
        throw new UnsupportedMediaTypeException(
          `Unsupported file type ${detected.mime} for college_id`,
        );
      }
      this.assertCompatibleExtension(originalExt, detected.ext);
      return {
        mimeType: detected.mime,
        extension: detected.ext,
        sizeBytes: input.buffer.length,
      };
    }

    if (IMAGE_MIME_TYPES.has(detected.mime) || detected.mime === 'application/pdf') {
      this.assertCompatibleExtension(originalExt, detected.ext);
      return {
        mimeType: detected.mime,
        extension: detected.ext,
        sizeBytes: input.buffer.length,
      };
    }

    if (detected.mime in OOXML_EXT_BY_MIME) {
      if (!input.buffer.includes(CONTENT_TYPES_MARKER)) {
        throw new UnsupportedMediaTypeException('Invalid Office document container');
      }
      const expectedExt = OOXML_EXT_BY_MIME[detected.mime];
      this.assertCompatibleExtension(originalExt, expectedExt);
      return {
        mimeType: detected.mime,
        extension: expectedExt,
        sizeBytes: input.buffer.length,
      };
    }

    if (detected.mime === 'application/zip' && originalExt in OOXML_MIME_BY_EXT) {
      if (!input.buffer.includes(CONTENT_TYPES_MARKER)) {
        throw new UnsupportedMediaTypeException(
          'ZIP payload does not contain valid OOXML [Content_Types].xml',
        );
      }
      return {
        mimeType: OOXML_MIME_BY_EXT[originalExt],
        extension: originalExt,
        sizeBytes: input.buffer.length,
      };
    }

    throw new UnsupportedMediaTypeException(
      `Unsupported file type ${detected.mime} for ${input.category}`,
    );
  }

  private assertCompatibleExtension(providedExt: string, detectedExt: string): void {
    if (!providedExt) return;
    const normalizedProvided = providedExt === 'jpeg' ? 'jpg' : providedExt;
    const normalizedDetected = detectedExt === 'jpeg' ? 'jpg' : detectedExt;
    if (normalizedProvided !== normalizedDetected) {
      throw new UnsupportedMediaTypeException(
        `File extension .${providedExt} does not match detected content type .${detectedExt}`,
      );
    }
  }
}
