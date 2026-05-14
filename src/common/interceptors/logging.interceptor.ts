import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, body } = request;
    const correlationId = request.correlationId || 'unknown';
    const userId = request.user?.id || 'anonymous';
    const userAgent = request.headers['user-agent'] || 'unknown';
    const startTime = Date.now();

    // Log incoming request
    this.logger.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'INFO',
        service: 'payment-provider',
        eventType: 'REQUEST_RECEIVED',
        correlationId,
        userId,
        method,
        path: url,
        userAgent,
        // Never log sensitive data like card numbers or passwords
        bodyKeys: body ? Object.keys(body) : [],
      }),
    );

    return next.handle().pipe(
      tap({
        next: () => {
          const response = context.switchToHttp().getResponse();
          const duration = Date.now() - startTime;

          this.logger.log(
            JSON.stringify({
              timestamp: new Date().toISOString(),
              level: 'INFO',
              service: 'payment-provider',
              eventType: 'REQUEST_COMPLETED',
              correlationId,
              userId,
              method,
              path: url,
              statusCode: response.statusCode,
              duration: `${duration}ms`,
            }),
          );
        },
        error: (error) => {
          const duration = Date.now() - startTime;

          this.logger.error(
            JSON.stringify({
              timestamp: new Date().toISOString(),
              level: 'ERROR',
              service: 'payment-provider',
              eventType: 'REQUEST_FAILED',
              correlationId,
              userId,
              method,
              path: url,
              statusCode: error?.status || 500,
              duration: `${duration}ms`,
              error: error?.message || 'Unknown error',
            }),
          );
        },
      }),
    );
  }
}
