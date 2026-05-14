import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { Card } from './entities/card.entity';
import { CreateCardDto } from './dto/create-card.dto';
import { CardResponseDto } from './dto/card-response.dto';
import {
  validateLuhn,
  detectCardBrand,
  getLastFourDigits,
} from '../../common/utils/luhn.util';
import { encrypt } from '../../common/utils/encryption.util';

@Injectable()
export class CardsService {
  private readonly logger = new Logger(CardsService.name);
  private readonly encryptionKey: string;

  constructor(
    @InjectRepository(Card)
    private readonly cardsRepository: Repository<Card>,
    private readonly configService: ConfigService,
  ) {
    this.encryptionKey = this.configService.get<string>(
      'encryption.cardEncryptionKey',
      '',
    );
  }

  async createCard(
    userId: string,
    createCardDto: CreateCardDto,
  ): Promise<CardResponseDto> {
    if (!validateLuhn(createCardDto.cardNumber)) {
      throw new BadRequestException('Invalid card number (failed Luhn check)');
    }

    const now = new Date();
    const expiryDate = new Date(
      parseInt(createCardDto.expiryYear, 10),
      parseInt(createCardDto.expiryMonth, 10) - 1,
    );
    if (expiryDate < now) {
      throw new BadRequestException('Card has expired');
    }

    const cardBrand = detectCardBrand(createCardDto.cardNumber);

    const encryptedCardNumber = encrypt(
      createCardDto.cardNumber,
      this.encryptionKey,
    );
    const encryptedCvv = encrypt(createCardDto.cvv, this.encryptionKey);

    const lastFour = getLastFourDigits(createCardDto.cardNumber);

    const token = `tok_${randomUUID().replace(/-/g, '')}`;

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

    this.logger.log(
      `Card created: ${savedCard.id} (****${lastFour}) for user ${userId}`,
    );

    return CardResponseDto.fromEntity(savedCard);
  }

  async getUserCards(userId: string): Promise<CardResponseDto[]> {
    const cards = await this.cardsRepository.find({
      where: { userId, isActive: true },
      order: { createdAt: 'DESC' },
    });

    return cards.map((card) => CardResponseDto.fromEntity(card));
  }

  async deleteCard(userId: string, cardId: string): Promise<void> {
    const card = await this.cardsRepository.findOne({
      where: { id: cardId, userId },
    });

    if (!card) {
      throw new NotFoundException('Card not found');
    }

    card.isActive = false;
    await this.cardsRepository.save(card);

    this.logger.log(`Card deactivated: ${cardId} for user ${userId}`);
  }

  async findCardByToken(token: string, userId: string): Promise<Card | null> {
    return this.cardsRepository.findOne({
      where: { token, userId, isActive: true },
    });
  }
}
