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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var CardsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.CardsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const config_1 = require("@nestjs/config");
const crypto_1 = require("crypto");
const card_entity_1 = require("./entities/card.entity");
const card_response_dto_1 = require("./dto/card-response.dto");
const luhn_util_1 = require("../../common/utils/luhn.util");
const encryption_util_1 = require("../../common/utils/encryption.util");
let CardsService = CardsService_1 = class CardsService {
    cardsRepository;
    configService;
    logger = new common_1.Logger(CardsService_1.name);
    encryptionKey;
    constructor(cardsRepository, configService) {
        this.cardsRepository = cardsRepository;
        this.configService = configService;
        this.encryptionKey = this.configService.get('encryption.cardEncryptionKey', '');
    }
    async createCard(userId, createCardDto) {
        if (!(0, luhn_util_1.validateLuhn)(createCardDto.cardNumber)) {
            throw new common_1.BadRequestException('Invalid card number (failed Luhn check)');
        }
        const now = new Date();
        const expiryDate = new Date(parseInt(createCardDto.expiryYear, 10), parseInt(createCardDto.expiryMonth, 10) - 1);
        if (expiryDate < now) {
            throw new common_1.BadRequestException('Card has expired');
        }
        const cardBrand = (0, luhn_util_1.detectCardBrand)(createCardDto.cardNumber);
        const encryptedCardNumber = (0, encryption_util_1.encrypt)(createCardDto.cardNumber, this.encryptionKey);
        const encryptedCvv = (0, encryption_util_1.encrypt)(createCardDto.cvv, this.encryptionKey);
        const lastFour = (0, luhn_util_1.getLastFourDigits)(createCardDto.cardNumber);
        const token = `tok_${(0, crypto_1.randomUUID)().replace(/-/g, '')}`;
        const card = this.cardsRepository.create({
            userId,
            encryptedCardNumber,
            cardNumberLastFour: lastFour,
            cardholderName: createCardDto.cardholderName,
            expiryMonth: createCardDto.expiryMonth,
            expiryYear: createCardDto.expiryYear,
            encryptedCvv,
            cardBrand,
            token,
            isActive: true,
        });
        const savedCard = await this.cardsRepository.save(card);
        this.logger.log(`Card created: ${savedCard.id} (****${lastFour}) for user ${userId}`);
        return card_response_dto_1.CardResponseDto.fromEntity(savedCard);
    }
    async getUserCards(userId) {
        const cards = await this.cardsRepository.find({
            where: { userId, isActive: true },
            order: { createdAt: 'DESC' },
        });
        return cards.map((card) => card_response_dto_1.CardResponseDto.fromEntity(card));
    }
    async deleteCard(userId, cardId) {
        const card = await this.cardsRepository.findOne({
            where: { id: cardId, userId },
        });
        if (!card) {
            throw new common_1.NotFoundException('Card not found');
        }
        card.isActive = false;
        await this.cardsRepository.save(card);
        this.logger.log(`Card deactivated: ${cardId} for user ${userId}`);
    }
    async findCardByToken(token, userId) {
        return this.cardsRepository.findOne({
            where: { token, userId, isActive: true },
        });
    }
};
exports.CardsService = CardsService;
exports.CardsService = CardsService = CardsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(card_entity_1.Card)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        config_1.ConfigService])
], CardsService);
//# sourceMappingURL=cards.service.js.map