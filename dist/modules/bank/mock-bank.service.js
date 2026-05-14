"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var MockBankService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.MockBankService = exports.BankErrorCode = void 0;
exports.isRetryableError = isRetryableError;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
var BankErrorCode;
(function (BankErrorCode) {
    BankErrorCode["INSUFFICIENT_FUNDS"] = "INSUFFICIENT_FUNDS";
    BankErrorCode["INVALID_CARD"] = "INVALID_CARD";
    BankErrorCode["CARD_EXPIRED"] = "CARD_EXPIRED";
    BankErrorCode["NETWORK_TIMEOUT"] = "NETWORK_TIMEOUT";
    BankErrorCode["RATE_LIMIT_EXCEEDED"] = "RATE_LIMIT_EXCEEDED";
})(BankErrorCode || (exports.BankErrorCode = BankErrorCode = {}));
function isRetryableError(errorCode) {
    const retryableErrors = [
        BankErrorCode.NETWORK_TIMEOUT,
        BankErrorCode.RATE_LIMIT_EXCEEDED,
    ];
    return retryableErrors.includes(errorCode);
}
let MockBankService = MockBankService_1 = class MockBankService {
    logger = new common_1.Logger(MockBankService_1.name);
    async processPayment(_cardToken, _amount, _currency) {
        const responseTime = Math.floor(Math.random() * 2900) + 100;
        await this.delay(responseTime);
        const random = Math.random() * 100;
        let response;
        if (random < 85) {
            const authCode = `AUTH_${(0, crypto_1.randomUUID)().replace(/-/g, '').substring(0, 12).toUpperCase()}`;
            response = {
                success: true,
                authorizationCode: authCode,
                responseTimeMs: responseTime,
            };
        }
        else if (random < 93) {
            response = {
                success: false,
                errorCode: BankErrorCode.INSUFFICIENT_FUNDS,
                errorMessage: 'Insufficient funds in the account',
                responseTimeMs: responseTime,
            };
        }
        else if (random < 95) {
            response = {
                success: false,
                errorCode: BankErrorCode.INVALID_CARD,
                errorMessage: 'The card number is invalid or not recognized',
                responseTimeMs: responseTime,
            };
        }
        else if (random < 97) {
            response = {
                success: false,
                errorCode: BankErrorCode.CARD_EXPIRED,
                errorMessage: 'The card has expired',
                responseTimeMs: responseTime,
            };
        }
        else if (random < 99) {
            response = {
                success: false,
                errorCode: BankErrorCode.NETWORK_TIMEOUT,
                errorMessage: 'The request to the card network timed out',
                responseTimeMs: responseTime,
            };
        }
        else {
            response = {
                success: false,
                errorCode: BankErrorCode.RATE_LIMIT_EXCEEDED,
                errorMessage: 'Too many requests to the card network',
                responseTimeMs: responseTime,
            };
        }
        this.logger.log(JSON.stringify({
            eventType: 'BANK_RESPONSE',
            success: response.success,
            errorCode: response.errorCode || null,
            responseTimeMs: responseTime,
        }));
        return response;
    }
    delay(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
};
exports.MockBankService = MockBankService;
exports.MockBankService = MockBankService = MockBankService_1 = __decorate([
    (0, common_1.Injectable)()
], MockBankService);
//# sourceMappingURL=mock-bank.service.js.map