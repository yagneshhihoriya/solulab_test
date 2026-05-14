import { Transaction } from './transaction.entity';
export declare class TransactionHistory {
    id: string;
    transactionId: string;
    transaction: Transaction;
    fromStatus: string;
    toStatus: string;
    reason: string | null;
    metadata: Record<string, any> | null;
    createdAt: Date;
}
