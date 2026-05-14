import { User } from '../../users/entities/user.entity';
import { Card } from '../../cards/entities/card.entity';
import { TransactionHistory } from './transaction-history.entity';
export declare enum TransactionStatus {
    INITIATED = "INITIATED",
    PROCESSING = "PROCESSING",
    AUTHORIZED = "AUTHORIZED",
    CAPTURED = "CAPTURED",
    FAILED = "FAILED",
    RETRYING = "RETRYING"
}
export declare class Transaction {
    id: string;
    userId: string;
    user: User;
    cardId: string;
    card: Card;
    idempotencyKey: string;
    status: TransactionStatus;
    amount: number;
    currency: string;
    description: string | null;
    authorizationCode: string | null;
    errorCode: string | null;
    errorMessage: string | null;
    retryCount: number;
    metadata: Record<string, any> | null;
    history: TransactionHistory[];
    createdAt: Date;
    updatedAt: Date;
}
