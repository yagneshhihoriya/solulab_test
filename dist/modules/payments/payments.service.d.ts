import { Repository, DataSource } from 'typeorm';
import { Transaction } from './entities/transaction.entity';
import { TransactionHistory } from './entities/transaction-history.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentResponseDto } from './dto/payment-response.dto';
import { CardsService } from '../cards/cards.service';
import { RetryService } from '../retry/retry.service';
export declare class PaymentsService {
    private readonly transactionRepository;
    private readonly historyRepository;
    private readonly cardsService;
    private readonly retryService;
    private readonly dataSource;
    private readonly logger;
    constructor(transactionRepository: Repository<Transaction>, historyRepository: Repository<TransactionHistory>, cardsService: CardsService, retryService: RetryService, dataSource: DataSource);
    createPayment(userId: string, createPaymentDto: CreatePaymentDto, correlationId: string): Promise<PaymentResponseDto>;
    getPayment(userId: string, transactionId: string): Promise<PaymentResponseDto>;
    getUserPayments(userId: string, page?: number, limit?: number): Promise<{
        data: PaymentResponseDto[];
        total: number;
        page: number;
        limit: number;
    }>;
    private transitionStateAndSave;
    private transitionState;
    private recordHistory;
}
