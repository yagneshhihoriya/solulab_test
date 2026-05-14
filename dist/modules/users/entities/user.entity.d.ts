import { Card } from '../../cards/entities/card.entity';
import { Transaction } from '../../payments/entities/transaction.entity';
export declare class User {
    id: string;
    email: string;
    passwordHash: string;
    firstName: string;
    lastName: string;
    cards: Card[];
    transactions: Transaction[];
    createdAt: Date;
    updatedAt: Date;
}
