"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CardResponseDto = void 0;
class CardResponseDto {
    id;
    token;
    cardNumberLastFour;
    cardholderName;
    expiryMonth;
    expiryYear;
    cardBrand;
    isActive;
    createdAt;
    static fromEntity(card) {
        const dto = new CardResponseDto();
        dto.id = card.id;
        dto.token = card.token;
        dto.cardNumberLastFour = card.cardNumberLastFour;
        dto.cardholderName = card.cardholderName;
        dto.expiryMonth = card.expiryMonth;
        dto.expiryYear = card.expiryYear;
        dto.cardBrand = card.cardBrand;
        dto.isActive = card.isActive;
        dto.createdAt = card.createdAt;
        return dto;
    }
}
exports.CardResponseDto = CardResponseDto;
//# sourceMappingURL=card-response.dto.js.map