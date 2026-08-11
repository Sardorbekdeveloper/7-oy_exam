import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

const SENSITIVE_KEYS = [
  'password',
  'passwordHash',
  'newPassword',
  'oldPassword',
  'token',
  'accessToken',
  'refreshToken',
  'refreshTokenHash',
  'otp',
  'code',
  'secret',
];

function redact(obj: any): any {
  if (!obj || typeof obj !== 'object') return obj;
  const clone: any = Array.isArray(obj) ? [] : {};
  for (const key of Object.keys(obj)) {
    if (SENSITIVE_KEYS.some((k) => key.toLowerCase().includes(k.toLowerCase()))) {
      clone[key] = '***REDACTED***';
    } else if (typeof obj[key] === 'object') {
      clone[key] = redact(obj[key]);
    } else {
      clone[key] = obj[key];
    }
  }
  return clone;
}

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const req = context.switchToHttp().getRequest();
    const { method, originalUrl, body, ip } = req;
    const start = Date.now();

    this.logger.log(`--> ${method} ${originalUrl} ${JSON.stringify(redact(body))} ip=${ip}`);

    return next.handle().pipe(
      tap({
        next: () => {
          const res = context.switchToHttp().getResponse();
          const ms = Date.now() - start;
          this.logger.log(`<-- ${method} ${originalUrl} ${res.statusCode} ${ms}ms`);
        },
        error: (err) => {
          const ms = Date.now() - start;
          this.logger.error(`<-x ${method} ${originalUrl} ${ms}ms - ${err.message}`);
        },
      }),
    );
  }
}
