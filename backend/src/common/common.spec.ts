import { Writable } from 'node:stream';
import {
  ArgumentsHost,
  BadRequestException,
  CallHandler,
  ExecutionContext,
  StreamableFile,
} from '@nestjs/common';
import pino from 'pino';
import { lastValueFrom, of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { PasswordHasherService } from './crypto/password-hasher.service.js';
import { AllExceptionsFilter } from './filters/all-exceptions.filter.js';
import { UniformResponseInterceptor } from './interceptors/uniform-response.interceptor.js';
import {
  PINO_REDACT_PATHS,
  createPinoLoggerConfig,
  extractValidRequestId,
} from './logger/logger.config.js';
import { validateEnv } from '../config/env.validation.js';

function createMockExecutionContext(): ExecutionContext {
  return {} as ExecutionContext;
}

function createMockArgumentsHost() {
  let statusCode = 200;
  let jsonBody: unknown;
  const response = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(body: unknown) {
      jsonBody = body;
      return this;
    },
  };
  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost;

  return {
    host,
    getResult: () => ({ statusCode, jsonBody }),
  };
}

describe('Common Backend Primitives', () => {
  it('UniformResponseInterceptor wraps plain objects and preserves StreamableFile', async () => {
    const interceptor = new UniformResponseInterceptor();
    const ctx = createMockExecutionContext();

    const wrapped = await lastValueFrom(
      interceptor.intercept(ctx, { handle: () => of({ ok: true }) } as CallHandler),
    );
    expect(wrapped).toEqual({ success: true, data: { ok: true } });

    const preShaped = await lastValueFrom(
      interceptor.intercept(ctx, {
        handle: () => of({ success: true, data: { id: 1 }, message: 'done' }),
      } as CallHandler),
    );
    expect(preShaped).toEqual({ success: true, data: { id: 1 }, message: 'done' });

    const streamable = new StreamableFile(Buffer.from('binary-bytes'));
    const untouched = await lastValueFrom(
      interceptor.intercept(ctx, { handle: () => of(streamable) } as CallHandler),
    );
    expect(untouched).toBe(streamable);
  });

  it('AllExceptionsFilter maps validation, Prisma, and internal errors safely', () => {
    const filter = new AllExceptionsFilter();

    const validationHost = createMockArgumentsHost();
    filter.catch(new BadRequestException(['email must be an email']), validationHost.host);
    expect(validationHost.getResult()).toEqual({
      statusCode: 400,
      jsonBody: {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'email must be an email',
        },
      },
    });

    const p2002Host = createMockArgumentsHost();
    filter.catch({ code: 'P2002' }, p2002Host.host);
    expect(p2002Host.getResult()).toEqual({
      statusCode: 409,
      jsonBody: {
        success: false,
        error: {
          code: 'CONFLICT',
          message: 'A record with the same unique identifier already exists',
        },
      },
    });

    const p2025Host = createMockArgumentsHost();
    filter.catch({ code: 'P2025' }, p2025Host.host);
    expect(p2025Host.getResult().statusCode).toBe(404);

    const internalHost = createMockArgumentsHost();
    const errorSpy = vi
      .spyOn((filter as unknown as { logger: { error: () => void } }).logger, 'error')
      .mockImplementation(() => undefined);
    filter.catch(new Error('db secret internal connection failure'), internalHost.host);
    errorSpy.mockRestore();

    const internalResult = internalHost.getResult();
    expect(internalResult.statusCode).toBe(500);
    expect(internalResult.jsonBody).toEqual({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected internal error occurred',
      },
    });
    expect(JSON.stringify(internalResult.jsonBody)).not.toContain('db secret internal');
  });

  it('PasswordHasherService hashes and verifies with Argon2id', async () => {
    const hasher = new PasswordHasherService();
    const hashed = await hasher.hashPassword('StrongCampusPass#2026');

    expect(hashed.startsWith('$argon2id$')).toBe(true);
    await expect(hasher.verifyPassword(hashed, 'StrongCampusPass#2026')).resolves.toBe(true);
    await expect(hasher.verifyPassword(hashed, 'wrong-password')).resolves.toBe(false);
    await expect(hasher.verifyPassword('not-a-valid-phc-hash', 'anything')).resolves.toBe(false);
  });

  it('Pino config redacts authorization and cookie headers and validates request IDs', async () => {
    const factoryResult = await createPinoLoggerConfig().useFactory();
    const pinoHttp = (factoryResult as { pinoHttp: Record<string, unknown> }).pinoHttp;

    expect(pinoHttp.redact).toEqual({
      paths: PINO_REDACT_PATHS,
      censor: '[REDACTED]',
    });

    const lines: string[] = [];
    const sink = new Writable({
      write(chunk, _enc, cb) {
        lines.push(chunk.toString());
        cb();
      },
    });

    const testLogger = pino(
      {
        redact: pinoHttp.redact as { paths: string[]; censor: string },
      },
      sink,
    );

    testLogger.info({
      req: {
        headers: {
          authorization: 'Bearer super-secret-jwt',
          cookie: 'saic_admin_session=secret-cookie',
          'x-request-id': 'req-123',
        },
        body: {
          password: 'my-secret-password',
          refreshToken: 'my-refresh-token',
          otp: '123456',
        },
      },
    });

    const output = lines.join('');
    expect(output).not.toContain('super-secret-jwt');
    expect(output).not.toContain('secret-cookie');
    expect(output).not.toContain('my-secret-password');
    expect(output).not.toContain('my-refresh-token');
    expect(output).not.toContain('123456');
    expect(output).toContain('[REDACTED]');

    expect(extractValidRequestId('valid-req_1.0')).toBe('valid-req_1.0');
    expect(extractValidRequestId('invalid header with spaces')).toBeNull();
  });

  it('validateEnv enforces production secret length and allows SKIP_DB_CONNECT offline', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/saic_campus_dev',
        STORAGE_SIGNING_SECRET: 'too-short',
      }),
    ).toThrow(/STORAGE_SIGNING_SECRET/);

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const offline = validateEnv({
      NODE_ENV: 'development',
      SKIP_DB_CONNECT: 'true',
    });
    expect(offline.STORAGE_DRIVER).toBe('local');
    expect(offline.STORAGE_SIGNING_SECRET.length).toBeGreaterThanOrEqual(32);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('STORAGE_SIGNING_SECRET, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET'),
    );
    warnSpy.mockRestore();
  });

  it('validateEnv rejects missing, placeholder, and matching secrets in production and warns safely in dev', () => {
    const validDb = 'postgresql://postgres:postgres@localhost:5432/saic_campus_dev';
    const validSigning = 'a-very-strong-storage-signing-secret-32chars!';
    const validAccess = 'a-very-strong-jwt-access-secret-32chars-min!';
    const validRefresh = 'a-very-strong-jwt-refresh-secret-32chars-min!';

    // Missing secrets in production
    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        DATABASE_URL: validDb,
      }),
    ).toThrow(/JWT_ACCESS_SECRET/);

    // Placeholder secrets in production
    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        DATABASE_URL: validDb,
        STORAGE_SIGNING_SECRET: 'replace-with-random-32-character-secret-value',
        JWT_ACCESS_SECRET: validAccess,
        JWT_REFRESH_SECRET: validRefresh,
      }),
    ).toThrow(/STORAGE_SIGNING_SECRET/);

    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        DATABASE_URL: validDb,
        STORAGE_SIGNING_SECRET: validSigning,
        JWT_ACCESS_SECRET: 'dev-only-jwt-access-secret-32-chars-minimum',
        JWT_REFRESH_SECRET: validRefresh,
      }),
    ).toThrow(/JWT_ACCESS_SECRET/);

    // Matching access and refresh secrets
    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        DATABASE_URL: validDb,
        STORAGE_SIGNING_SECRET: validSigning,
        JWT_ACCESS_SECRET: validAccess,
        JWT_REFRESH_SECRET: validAccess,
      }),
    ).toThrow(/JWT_REFRESH_SECRET must be distinct/);

    // Valid distinct secrets in production — no warning
    const prodWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const prodEnv = validateEnv({
      NODE_ENV: 'production',
      DATABASE_URL: validDb,
      STORAGE_SIGNING_SECRET: validSigning,
      JWT_ACCESS_SECRET: validAccess,
      JWT_REFRESH_SECRET: validRefresh,
    });
    expect(prodEnv.JWT_ACCESS_SECRET).toBe(validAccess);
    expect(prodWarnSpy).not.toHaveBeenCalled();
    prodWarnSpy.mockRestore();

    // Placeholder secret in development warns without exposing the secret value
    const devWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const placeholderSecret = 'replace-with-my-local-secret-32-characters';
    validateEnv({
      NODE_ENV: 'development',
      SKIP_DB_CONNECT: 'true',
      STORAGE_SIGNING_SECRET: validSigning,
      JWT_ACCESS_SECRET: placeholderSecret,
      JWT_REFRESH_SECRET: validRefresh,
    });
    expect(devWarnSpy).toHaveBeenCalledTimes(1);
    const warningMsg = devWarnSpy.mock.calls[0]?.[0] as string;
    expect(warningMsg).toContain('JWT_ACCESS_SECRET');
    expect(warningMsg).not.toContain(placeholderSecret);
    devWarnSpy.mockRestore();
  });
});
