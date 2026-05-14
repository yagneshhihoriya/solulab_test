import { TransactionStatus } from '../entities/transaction.entity';
export declare class PaymentResponseDto {
    id: string;
    status: TransactionStatus;
    amount: number;
    currency: string;
    description: string | null;
    cardLastFour: string;
    cardBrand: string;
    authorizationCode: string | null;
    errorCode: string | null;
    errorMessage: string | null;
    retryCount: number;
    createdAt: Date;
    updatedAt: Date;
    static fromEntity(transaction: any): PaymentResponseDto;
}
