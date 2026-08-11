import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface PaginatedPayload<T> {
  items: T[];
  message?: string;
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

function isPaginated(payload: any): payload is PaginatedPayload<any> {
  return (
    payload &&
    typeof payload === 'object' &&
    Array.isArray(payload.items) &&
    payload.meta !== undefined
  );
}

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    // GraphQL context has no HTTP response wrapping needs
    const type = context.getType<'http' | 'graphql'>();

    return next.handle().pipe(
      map((result) => {
        if (type !== 'http') return result;

        // Allow handlers to opt out (e.g. file streaming) by returning raw Buffer/Stream
        if (result && result.__raw) {
          return result.payload;
        }

        if (isPaginated(result)) {
          return {
            success: true,
            message: result.message ?? 'OK',
            data: result.items,
            meta: result.meta,
          };
        }

        if (result && typeof result === 'object' && 'message' in result && 'data' in result) {
          return {
            success: true,
            message: result.message,
            data: result.data,
          };
        }

        return {
          success: true,
          message: 'OK',
          data: result ?? null,
        };
      }),
    );
  }
}
