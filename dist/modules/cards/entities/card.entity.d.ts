import { User } from '../../users/entities/user.entity';
import { Transaction } from '../../payments/entities/transaction.entity';
export declare class Card {
    id: string;
    userId: string;
    user: User;
    encryptedCardNumber: string;
    cardNumberLastFour: string;
    cardholderName: string;
    expiryMonth: string;
    expiryYear: string;
    encryptedCvv: string;
    cardBrand: string;
    token: string;
    isActive: boolean;
    transactions: Transaction[];
    createdAt: Date;
    updatedAt: Date;
}
