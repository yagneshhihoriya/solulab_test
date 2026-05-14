"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LoggingInterceptor = void 0;
const common_1 = require("@nestjs/common");
const rxjs_1 = require("rxjs");
let LoggingInterceptor = class LoggingInterceptor {
    logger = new common_1.Logger('HTTP');
    intercept(context, next) {
        const request = context.switchToHttp().getRequest();
        const { method, url, body } = request;
        const correlationId = request.correlationId || 'unknown';
        const userId = request.user?.id || 'anonymous';
        const userAgent = request.headers['user-agent'] || 'unknown';
        const startTime = Date.now();
        this.logger.log(JSON.stringify({
            timestamp: new Date().toISOString(),
            level: 'INFO',
            service: 'payment-provider',
            eventType: 'REQUEST_RECEIVED',
            correlationId,
            userId,
            method,
            path: url,
            userAgent,
            bodyKeys: body ? Object.keys(body) : [],
        }));
        return next.handle().pipe((0, rxjs_1.tap)({
            next: () => {
                const response = context.switchToHttp().getResponse();
                const duration = Date.now() - startTime;
                this.logger.log(JSON.stringify({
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
                }));
            },
            error: (error) => {
                const duration = Date.now() - startTime;
                this.logger.error(JSON.stringify({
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
                }));
            },
        }));
    }
};
exports.LoggingInterceptor = LoggingInterceptor;
exports.LoggingInterceptor = LoggingInterceptor = __decorate([
    (0, common_1.Injectable)()
], LoggingInterceptor);
//# sourceMappingURL=logging.interceptor.js.map