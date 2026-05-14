"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var RetryService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RetryService = void 0;
const common_1 = require("@nestjs/common");
const mock_bank_service_1 = require("../bank/mock-bank.service");
let RetryService = RetryService_1 = class RetryService {
    mockBankService;
    logger = new common_1.Logger(RetryService_1.name);
    MAX_RETRIES = 3;
    BASE_DELAY_MS = 500;
    MAX_DELAY_MS = 10000;
    JITTER_MAX_MS = 500;
    constructor(mockBankService) {
        this.mockBankService = mockBankService;
    }
    async executeWithRetry(cardToken, amount, currency, transactionId, correlationId) {
        let lastResponse = null;
        let attempt = 0;
        while (attempt <= this.MAX_RETRIES) {
            try {
                const response = await this.mockBankService.processPayment(cardToken, amount, currency);
                lastResponse = response;
                if (response.success ||
                    (response.errorCode && !(0, mock_bank_service_1.isRetryableError)(response.errorCode))) {
                    return {
                        finalResponse: response,
                        totalAttempts: attempt + 1,
                        wasRetried: attempt > 0,
                    };
                }
                if (attempt < this.MAX_RETRIES) {
                    const delay = this.calculateDelay(attempt);
                    this.logger.warn(JSON.stringify({
                        eventType: 'RETRY_ATTEMPT',
                        transactionId,
                        correlationId,
                        attempt: attempt + 1,
                        maxRetries: this.MAX_RETRIES,
                        errorCode: response.errorCode,
                        errorMessage: response.errorMessage,
                        nextRetryDelayMs: delay,
                    }));
                    await this.delay(delay);
                }
                else {
                    this.logger.error(JSON.stringify({
                        eventType: 'RETRY_EXHAUSTED',
                        transactionId,
                        correlationId,
                        totalAttempts: attempt + 1,
                        lastErrorCode: response.errorCode,
                        lastErrorMessage: response.errorMessage,
                    }));
                }
                attempt++;
            }
            catch (error) {
                this.logger.error(JSON.stringify({
                    eventType: 'RETRY_CONNECTION_ERROR',
                    transactionId,
                    correlationId,
                    attempt: attempt + 1,
                    error: error instanceof Error ? error.message : 'Unknown error',
                }));
                if (attempt < this.MAX_RETRIES) {
                    const delay = this.calculateDelay(attempt);
                    await this.delay(delay);
                }
                lastResponse = {
                    success: false,
                    errorCode: mock_bank_service_1.BankErrorCode.NETWORK_TIMEOUT,
                    errorMessage: 'Connection error during bank API call',
                    responseTimeMs: 0,
                };
                attempt++;
            }
        }
        return {
            finalResponse: lastResponse,
            totalAttempts: attempt,
            wasRetried: true,
        };
    }
    calculateDelay(attempt) {
        const exponentialDelay = this.BASE_DELAY_MS * Math.pow(2, attempt);
        const jitter = Math.random() * this.JITTER_MAX_MS;
        return Math.min(exponentialDelay + jitter, this.MAX_DELAY_MS);
    }
    delay(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
};
exports.RetryService = RetryService;
exports.RetryService = RetryService = RetryService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [mock_bank_service_1.MockBankService])
], RetryService);
//# sourceMappingURL=retry.service.js.map