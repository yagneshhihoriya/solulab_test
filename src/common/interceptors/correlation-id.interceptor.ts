import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { randomUUID } from 'crypto';

@Injectable()
export class CorrelationIdInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    // Use existing correlation ID from header or generate a new one
    const correlationId = request.headers['x-correlation-id'] || randomUUID();

    // Attach to request for use throughout the request lifecycle
    request.correlationId = correlationId;

    // Include in response headers for client-side tracing
    response.setHeader('X-Correlation-ID', correlationId);

    return next.handle();
  }
}
