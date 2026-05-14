"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const helmet_1 = __importDefault(require("helmet"));
const app_module_1 = require("./app.module");
async function bootstrap() {
    const logger = new common_1.Logger('Bootstrap');
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    const configService = app.get(config_1.ConfigService);
    const port = configService.get('app.port', 3000);
    const apiPrefix = configService.get('app.apiPrefix', 'api');
    app.setGlobalPrefix(apiPrefix);
    app.use((0, helmet_1.default)());
    app.enableCors({
        origin: '*',
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
        allowedHeaders: [
            'Content-Type',
            'Authorization',
            'X-Correlation-ID',
            'Idempotency-Key',
        ],
        exposedHeaders: ['X-Correlation-ID'],
    });
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: {
            enableImplicitConversion: true,
        },
    }));
    await app.listen(port);
    logger.log(` Payment Provider API running on http://localhost:${port}/${apiPrefix}`);
    logger.log(` Metrics available at http://localhost:${port}/${apiPrefix}/metrics`);
    logger.log(` Health check at http://localhost:${port}/${apiPrefix}/health`);
}
bootstrap();
//# sourceMappingURL=main.js.map