import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Card } from './entities/card.entity';
import { CreateCardDto } from './dto/create-card.dto';
import { CardResponseDto } from './dto/card-response.dto';
export declare class CardsService {
    private readonly cardsRepository;
    private readonly configService;
    private readonly logger;
    private readonly encryptionKey;
    constructor(cardsRepository: Repository<Card>, configService: ConfigService);
    createCard(userId: string, createCardDto: CreateCardDto): Promise<CardResponseDto>;
    getUserCards(userId: string): Promise<CardResponseDto[]>;
    deleteCard(userId: string, cardId: string): Promise<void>;
    findCardByToken(token: string, userId: string): Promise<Card | null>;
}
