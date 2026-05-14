export declare enum BankErrorCode {
    INSUFFICIENT_FUNDS = "INSUFFICIENT_FUNDS",
    INVALID_CARD = "INVALID_CARD",
    CARD_EXPIRED = "CARD_EXPIRED",
    NETWORK_TIMEOUT = "NETWORK_TIMEOUT",
    RATE_LIMIT_EXCEEDED = "RATE_LIMIT_EXCEEDED"
}
export interface BankResponse {
    success: boolean;
    authorizationCode?: string;
    errorCode?: BankErrorCode;
    errorMessage?: string;
    responseTimeMs: number;
}
export declare function isRetryableError(errorCode: BankErrorCode): boolean;
export declare class MockBankService {
    private readonly logger;
    processPayment(_cardToken: string, _amount: number, _currency: string): Promise<BankResponse>;
    private delay;
}
