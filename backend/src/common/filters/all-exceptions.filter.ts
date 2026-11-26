import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

interface ErrorPayload {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

const STATUS_TO_CODE: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'PAYLOAD_TOO_LARGE',
  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: 'UNSUPPORTED_MEDIA_TYPE',
  [HttpStatus.TOO_MANY_REQUESTS]: 'TOO_MANY_REQUESTS',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'SERVICE_UNAVAILABLE',
};

function isPrismaKnownError(err: unknown): err is { code: string } {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    typeof (err as Record<string, unknown>).code === 'string'
  );
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_SERVER_ERROR';
    let message = 'An unexpected internal error occurred';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const rawResponse = exception.getResponse();

      if (typeof rawResponse === 'string') {
        code = STATUS_TO_CODE[status] ?? 'HTTP_ERROR';
        message = rawResponse;
      } else if (typeof rawResponse === 'object' && rawResponse !== null) {
        const body = rawResponse as Record<string, unknown>;
        if (exception instanceof BadRequestException && Array.isArray(body.message)) {
          code = 'VALIDATION_ERROR';
          message = body.message.map((item) => String(item)).join('; ');
        } else {
          code =
            typeof body.code === 'string' && body.code.length > 0
              ? body.code
              : (STATUS_TO_CODE[status] ?? 'HTTP_ERROR');
          if (typeof body.message === 'string' && body.message.length > 0) {
            message = body.message;
          } else if (Array.isArray(body.message)) {
            message = body.message.map((item) => String(item)).join('; ');
          } else {
            message = exception.message;
          }
        }
      }
    } else if (isPrismaKnownError(exception)) {
      if (exception.code === 'P2002') {
        status = HttpStatus.CONFLICT;
        code = 'CONFLICT';
        message = 'A record with the same unique identifier already exists';
      } else if (exception.code === 'P2025') {
        status = HttpStatus.NOT_FOUND;
        code = 'NOT_FOUND';
        message = 'The requested record could not be found';
      } else {
        this.logger.error(`Unhandled Prisma error code=${exception.code}`);
      }
    } else {
      const safeDetail = exception instanceof Error ? exception.message : 'Unknown error';
      this.logger.error(
        `Unhandled server exception: ${safeDetail}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    const payload: ErrorPayload = {
      success: false,
      error: {
        code,
        message,
      },
    };

    response.status(status).json(payload);
  }
}
