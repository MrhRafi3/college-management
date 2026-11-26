import path from 'node:path';
import {
  BadRequestException,
  Controller,
  ForbiddenException,
  Get,
  Inject,
  NotFoundException,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { ApiOkResponse, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { storageConfig } from '../config/storage.config.js';
import { SignedDownloadQueryDto } from './dto/signed-download-query.dto.js';
import { STORAGE_PROVIDER, type StorageProvider } from './storage.interface.js';
import { verifyStorageToken } from './storage-token.util.js';

const SAFE_INLINE_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function sanitizeDownloadFilename(objectKey: string): string {
  const base = path.posix.basename(objectKey);
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, '_');
  return cleaned.length > 0 ? cleaned : 'download';
}

function assertSafeObjectKeySyntax(objectKey: string): void {
  if (
    !objectKey ||
    objectKey.includes('\0') ||
    objectKey.includes('\\') ||
    objectKey.startsWith('/') ||
    objectKey.endsWith('.meta.json')
  ) {
    throw new BadRequestException({ code: 'INVALID_STORAGE_KEY', message: 'Invalid storage key' });
  }
  const segments = objectKey.split('/');
  if (segments.some((seg) => seg === '' || seg === '.' || seg === '..')) {
    throw new BadRequestException({ code: 'INVALID_STORAGE_KEY', message: 'Invalid storage key' });
  }
}

@ApiTags('Storage')
@Controller('storage')
export class StorageController {
  constructor(
    @Inject(STORAGE_PROVIDER) private readonly storageProvider: StorageProvider,
    @Inject(storageConfig.KEY) private readonly config: ConfigType<typeof storageConfig>,
  ) {}

  @Get('download')
  @ApiProduces('application/octet-stream')
  @ApiOkResponse({
    description: 'Streams private storage object bytes when signed HMAC token is valid',
    schema: { type: 'string', format: 'binary' },
  })
  async download(
    @Query() query: SignedDownloadQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    assertSafeObjectKeySyntax(query.key);

    const purpose = query.purpose ?? 'download';
    const isValid = verifyStorageToken(
      query.key,
      query.exp,
      query.sig,
      this.config.signingSecret,
      purpose,
    );
    if (!isValid) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'INVALID_OR_EXPIRED_STORAGE_TOKEN',
      });
    }

    const meta = await this.storageProvider.headObject(query.key);
    if (!meta) {
      throw new NotFoundException('Requested storage object was not found');
    }

    const stream = await this.storageProvider.openReadStream(query.key);
    const filename = sanitizeDownloadFilename(query.key);
    const allowInline =
      query.disposition === 'inline' && SAFE_INLINE_IMAGE_MIME_TYPES.has(meta.contentType);
    const disposition = allowInline ? 'inline' : 'attachment';

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Type', meta.contentType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `${disposition}; filename="${filename}"`);

    return new StreamableFile(stream);
  }
}
