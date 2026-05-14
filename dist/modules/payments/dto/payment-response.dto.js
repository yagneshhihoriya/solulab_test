"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentResponseDto = void 0;
class PaymentResponseDto {
    id;
    status;
    amount;
    currency;
    description;
    cardLastFour;
    cardBrand;
    authorizationCode;
    errorCode;
    errorMessage;
    retryCount;
    createdAt;
    updatedAt;
    static fromEntity(transaction) {
        const dto = new PaymentResponseDto();
        dto.id = transaction.id;
        dto.status = transaction.status;
        dto.amount = parseFloat(transaction.amount);
        dto.currency = transaction.currency;
        dto.description = transaction.description;
        dto.cardLastFour = transaction.card?.cardNumberLastFour || 'N/A';
        dto.cardBrand = transaction.card?.cardBrand || 'N/A';
        dto.authorizationCode = transaction.authorizationCode;
        dto.errorCode = transaction.errorCode;
        dto.errorMessage = transaction.errorMessage;
        dto.retryCount = transaction.retryCount;
        dto.createdAt = transaction.createdAt;
        dto.updatedAt = transaction.updatedAt;
        return dto;
    }
}
exports.PaymentResponseDto = PaymentResponseDto;
//# sourceMappingURL=payment-response.dto.js.map