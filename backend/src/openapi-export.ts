import 'reflect-metadata';
import fs from 'node:fs';
import path from 'node:path';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { ApiErrorDetailDto, ApiErrorEnvelopeDto } from './common/dto/api-response.dto.js';

process.env.SKIP_DB_CONNECT = 'true';

async function exportOpenApi(): Promise<void> {
  const { AppModule } = await import('./app.module.js');
  const app = await NestFactory.create(AppModule, { logger: false });
  app.setGlobalPrefix('api/v1');

  const swaggerConfig = new DocumentBuilder()
    .setTitle('SAIC CAMPUS API')
    .setDescription('SAIC Institute of Management and Technology — Centralized Digital Campus API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig, {
    extraModels: [ApiErrorEnvelopeDto, ApiErrorDetailDto],
  });

  const isDistSrc = import.meta.dirname.endsWith(`${path.sep}dist${path.sep}src`);
  const repoRoot = path.resolve(import.meta.dirname, isDistSrc ? '../../..' : '../..');
  const outPath = path.join(repoRoot, 'docs', 'openapi', 'openapi.json');

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(document, null, 2)}\n`, 'utf8');

  await app.close();
}

exportOpenApi().catch((err) => {
  console.error('Failed to export OpenAPI document:', err);
  process.exit(1);
});
