export class CardResponseDto {
  id!: string;
  token!: string;
  cardNumberLastFour!: string;
  cardholderName!: string;
  expiryMonth!: string;
  expiryYear!: string;
  cardBrand!: string;
  isActive!: boolean;
  createdAt!: Date;

  static fromEntity(card: any): CardResponseDto {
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
