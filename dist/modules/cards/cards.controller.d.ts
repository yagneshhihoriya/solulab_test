import { CardsService } from './cards.service';
import { CreateCardDto } from './dto/create-card.dto';
export declare class CardsController {
    private readonly cardsService;
    constructor(cardsService: CardsService);
    createCard(userId: string, createCardDto: CreateCardDto): Promise<import("./dto/card-response.dto").CardResponseDto>;
    getUserCards(userId: string): Promise<import("./dto/card-response.dto").CardResponseDto[]>;
    deleteCard(userId: string, cardId: string): Promise<{
        message: string;
    }>;
}
