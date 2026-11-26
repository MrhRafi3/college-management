import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { ApiErrorDetailDto, ApiErrorEnvelopeDto } from './common/dto/api-response.dto.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { UniformResponseInterceptor } from './common/interceptors/uniform-response.interceptor.js';
import { extractValidRequestId } from './common/logger/logger.config.js';
import { GLOBAL_VALIDATION_PIPE_OPTIONS } from './common/pipes/validation.options.js';

export interface ConfigureAppOptions {
  enableSwagger?: boolean;
}

export function configureApp(app: INestApplication, options?: ConfigureAppOptions): void {
  app.use((req: Request & { id?: unknown }, res: Response, next: NextFunction) => {
    const requestId =
      typeof req.id === 'string' && req.id.length > 0
        ? req.id
        : (extractValidRequestId(req.headers['x-request-id']) ?? randomUUID());
    req.id = requestId;
    if (!res.headersSent) {
      res.setHeader('x-request-id', requestId);
    }
    next();
  });

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  const corsOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  app.setGlobalPrefix('api/v1');
  app.useLogger(app.get(Logger));
  app.useGlobalPipes(new ValidationPipe(GLOBAL_VALIDATION_PIPE_OPTIONS));
  app.useGlobalInterceptors(new UniformResponseInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  if (options?.enableSwagger !== false) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('SAIC CAMPUS API')
      .setDescription(
        'SAIC Institute of Management and Technology — Centralized Digital Campus API',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const documentFactory = () =>
      SwaggerModule.createDocument(app, swaggerConfig, {
        extraModels: [ApiErrorEnvelopeDto, ApiErrorDetailDto],
      });
    SwaggerModule.setup('docs', app, documentFactory, {
      useGlobalPrefix: true,
    });
  }
}
