import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface UniformSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

@Injectable()
export class UniformResponseInterceptor<T> implements NestInterceptor<T, unknown> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<unknown> {
    return next.handle().pipe(
      map((payload) => {
        if (payload instanceof StreamableFile) {
          return payload;
        }
        if (
          payload !== null &&
          typeof payload === 'object' &&
          'success' in payload &&
          typeof (payload as Record<string, unknown>).success === 'boolean'
        ) {
          return payload;
        }
        return {
          success: true,
          data: payload,
        } satisfies UniformSuccessResponse<T>;
      }),
    );
  }
}
