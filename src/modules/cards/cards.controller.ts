import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CardsService } from './cards.service';
import { CreateCardDto } from './dto/create-card.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('cards')
@UseGuards(AuthGuard('jwt'))
export class CardsController {
  constructor(private readonly cardsService: CardsService) {}

  @Post()
  async createCard(
    @CurrentUser('id') userId: string,
    @Body() createCardDto: CreateCardDto,
  ) {
    return this.cardsService.createCard(userId, createCardDto);
  }

  @Get()
  async getUserCards(@CurrentUser('id') userId: string) {
    return this.cardsService.getUserCards(userId);
  }

  @Delete(':id')
  async deleteCard(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) cardId: string,
  ) {
    await this.cardsService.deleteCard(userId, cardId);
    return { message: 'Card deactivated successfully' };
  }
}
