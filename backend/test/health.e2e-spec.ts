import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??= 'postgresql://postgres:postgres@localhost:5432/saic_campus_test';

describe('Health & Global Hardening E2E', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('GET /api/v1/health returns uniform success envelope and PostgreSQL 17 readiness', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/health').expect(200);

    expect(response.body).toMatchObject({
      success: true,
      data: {
        status: 'ok',
        database: 'up',
        storageDriver: 'local',
      },
    });
    expect(typeof response.body.data.timestampUtc).toBe('string');
    expect(new Date(response.body.data.timestampUtc).toISOString()).toBe(
      response.body.data.timestampUtc,
    );
    expect(typeof response.headers['x-request-id']).toBe('string');
  });

  it('Unknown routes return uniform error envelope', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/does-not-exist').expect(404);

    expect(response.body).toEqual({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: expect.any(String),
      },
    });
  });

  it('Concurrent requests preserve isolated x-request-id response headers', async () => {
    const requestIds = ['req-a', 'req-b', 'req-c'];
    const responses = await Promise.all(
      requestIds.map((id) =>
        request(app.getHttpServer()).get('/api/v1/health').set('x-request-id', id).expect(200),
      ),
    );

    responses.forEach((res, idx) => {
      expect(res.headers['x-request-id']).toBe(requestIds[idx]);
    });
  });

  it('GET /api/v1/docs-json serves OpenAPI JSON documenting /api/v1/health', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/docs-json').expect(200);

    expect(response.body.openapi).toBeDefined();
    expect(response.body.paths['/api/v1/health']).toBeDefined();
  });

  it('PrismaService skips DB connect/disconnect cleanly when SKIP_DB_CONNECT=true', async () => {
    const prevSkip = process.env.SKIP_DB_CONNECT;
    process.env.SKIP_DB_CONNECT = 'true';
    const service = new PrismaService();
    try {
      await expect(service.onModuleInit()).resolves.toBeUndefined();
      await expect(service.onModuleDestroy()).resolves.toBeUndefined();
    } finally {
      if (prevSkip === undefined) {
        delete process.env.SKIP_DB_CONNECT;
      } else {
        process.env.SKIP_DB_CONNECT = prevSkip;
      }
    }
  });
});
