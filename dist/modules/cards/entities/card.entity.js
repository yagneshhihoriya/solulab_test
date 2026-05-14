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
exports.Card = void 0;
const typeorm_1 = require("typeorm");
const user_entity_1 = require("../../users/entities/user.entity");
const transaction_entity_1 = require("../../payments/entities/transaction.entity");
let Card = class Card {
    id;
    userId;
    user;
    encryptedCardNumber;
    cardNumberLastFour;
    cardholderName;
    expiryMonth;
    expiryYear;
    encryptedCvv;
    cardBrand;
    token;
    isActive;
    transactions;
    createdAt;
    updatedAt;
};
exports.Card = Card;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], Card.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], Card.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, (user) => user.cards),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], Card.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', name: 'encrypted_card_number' }),
    __metadata("design:type", String)
], Card.prototype, "encryptedCardNumber", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 4, name: 'card_number_last_four' }),
    __metadata("design:type", String)
], Card.prototype, "cardNumberLastFour", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, name: 'cardholder_name' }),
    __metadata("design:type", String)
], Card.prototype, "cardholderName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 2, name: 'expiry_month' }),
    __metadata("design:type", String)
], Card.prototype, "expiryMonth", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 4, name: 'expiry_year' }),
    __metadata("design:type", String)
], Card.prototype, "expiryYear", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', name: 'encrypted_cvv' }),
    __metadata("design:type", String)
], Card.prototype, "encryptedCvv", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20, name: 'card_brand' }),
    __metadata("design:type", String)
], Card.prototype, "cardBrand", void 0);
__decorate([
    (0, typeorm_1.Index)({ unique: true }),
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, unique: true }),
    __metadata("design:type", String)
], Card.prototype, "token", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'is_active' }),
    __metadata("design:type", Boolean)
], Card.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => transaction_entity_1.Transaction, (transaction) => transaction.card),
    __metadata("design:type", Array)
], Card.prototype, "transactions", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at' }),
    __metadata("design:type", Date)
], Card.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at' }),
    __metadata("design:type", Date)
], Card.prototype, "updatedAt", void 0);
exports.Card = Card = __decorate([
    (0, typeorm_1.Entity)('cards')
], Card);
//# sourceMappingURL=card.entity.js.map