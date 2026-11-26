import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { LoggerModuleAsyncParams } from 'nestjs-pino';

export const PINO_REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.body.password',
  'req.body.refreshToken',
  'req.body.otp',
];

const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;

export function extractValidRequestId(rawHeader: string | string[] | undefined): string | null {
  const candidate = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  if (typeof candidate !== 'string') {
    return null;
  }
  const trimmed = candidate.trim();
  if (!REQUEST_ID_PATTERN.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function resolveRequestId(req: IncomingMessage, res?: ServerResponse): string {
  const id = extractValidRequestId(req.headers['x-request-id']) ?? randomUUID();
  if (res && typeof res.setHeader === 'function' && !res.headersSent) {
    res.setHeader('x-request-id', id);
  }
  return id;
}

export function createPinoLoggerConfig(): LoggerModuleAsyncParams {
  return {
    useFactory: () => {
      const nodeEnv = process.env.NODE_ENV ?? 'development';
      const usePretty = nodeEnv === 'development' && process.env.LOG_PRETTY === 'true';

      return {
        pinoHttp: {
          level: nodeEnv === 'test' ? 'silent' : nodeEnv === 'production' ? 'info' : 'debug',
          genReqId: (req: IncomingMessage, res: ServerResponse) => resolveRequestId(req, res),
          redact: {
            paths: PINO_REDACT_PATHS,
            censor: '[REDACTED]',
          },
          transport: usePretty
            ? {
                target: 'pino-pretty',
                options: {
                  singleLine: true,
                  colorize: true,
                },
              }
            : undefined,
        },
      };
    },
  };
}
