import { MockBankService, BankResponse } from '../bank/mock-bank.service';
export interface RetryResult {
    finalResponse: BankResponse;
    totalAttempts: number;
    wasRetried: boolean;
}
export declare class RetryService {
    private readonly mockBankService;
    private readonly logger;
    private readonly MAX_RETRIES;
    private readonly BASE_DELAY_MS;
    private readonly MAX_DELAY_MS;
    private readonly JITTER_MAX_MS;
    constructor(mockBankService: MockBankService);
    executeWithRetry(cardToken: string, amount: number, currency: string, transactionId: string, correlationId: string): Promise<RetryResult>;
    private calculateDelay;
    private delay;
}
