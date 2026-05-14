export declare class CardResponseDto {
    id: string;
    token: string;
    cardNumberLastFour: string;
    cardholderName: string;
    expiryMonth: string;
    expiryYear: string;
    cardBrand: string;
    isActive: boolean;
    createdAt: Date;
    static fromEntity(card: any): CardResponseDto;
}
