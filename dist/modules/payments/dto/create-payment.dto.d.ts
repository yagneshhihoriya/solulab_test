export declare class CreatePaymentDto {
    cardToken: string;
    amount: number;
    currency: string;
    description?: string;
    idempotencyKey: string;
}
