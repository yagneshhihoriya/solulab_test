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
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateCardDto = void 0;
const class_validator_1 = require("class-validator");
class CreateCardDto {
    cardNumber;
    cardholderName;
    expiryMonth;
    expiryYear;
    cvv;
}
exports.CreateCardDto = CreateCardDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Card number is required' }),
    (0, class_validator_1.Matches)(/^\d{13,19}$/, {
        message: 'Card number must be between 13 and 19 digits',
    }),
    __metadata("design:type", String)
], CreateCardDto.prototype, "cardNumber", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Cardholder name is required' }),
    __metadata("design:type", String)
], CreateCardDto.prototype, "cardholderName", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 2, { message: 'Expiry month must be 2 digits (MM)' }),
    (0, class_validator_1.Matches)(/^(0[1-9]|1[0-2])$/, {
        message: 'Expiry month must be between 01 and 12',
    }),
    __metadata("design:type", String)
], CreateCardDto.prototype, "expiryMonth", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(4, 4, { message: 'Expiry year must be 4 digits (YYYY)' }),
    (0, class_validator_1.Matches)(/^\d{4}$/, { message: 'Expiry year must be a 4-digit number' }),
    __metadata("design:type", String)
], CreateCardDto.prototype, "expiryYear", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^\d{3,4}$/, { message: 'CVV must be 3 or 4 digits' }),
    __metadata("design:type", String)
], CreateCardDto.prototype, "cvv", void 0);
//# sourceMappingURL=create-card.dto.js.map