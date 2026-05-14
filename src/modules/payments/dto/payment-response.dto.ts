import { TransactionStatus } from '../entities/transaction.entity';

export class PaymentResponseDto {
  id!: string;
  status!: TransactionStatus;
  amount!: number;
  currency!: string;
  description!: string | null;
  cardLastFour!: string;
  cardBrand!: string;
  authorizationCode!: string | null;
  errorCode!: string | null;
  errorMessage!: string | null;
  retryCount!: number;
  createdAt!: Date;
  updatedAt!: Date;

  static fromEntity(transaction: any): PaymentResponseDto {
    const dto = new PaymentResponseDto();
    dto.id = transaction.id;
    dto.status = transaction.status;
    dto.amount = parseFloat(transaction.amount);
    dto.currency = transaction.currency;
    dto.description = transaction.description;
    dto.cardLastFour = transaction.card?.cardNumberLastFour || 'N/A';
    dto.cardBrand = transaction.card?.cardBrand || 'N/A';
    dto.authorizationCode = transaction.authorizationCode;
    dto.errorCode = transaction.errorCode;
    dto.errorMessage = transaction.errorMessage;
    dto.retryCount = transaction.retryCount;
    dto.createdAt = transaction.createdAt;
    dto.updatedAt = transaction.updatedAt;
    return dto;
  }
}
