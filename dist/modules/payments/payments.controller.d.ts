import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import type { Request } from 'express';
export declare class PaymentsController {
    private readonly paymentsService;
    constructor(paymentsService: PaymentsService);
    createPayment(userId: string, createPaymentDto: CreatePaymentDto, request: Request): Promise<import("./dto/payment-response.dto").PaymentResponseDto>;
    getPayment(userId: string, transactionId: string): Promise<import("./dto/payment-response.dto").PaymentResponseDto>;
    getUserPayments(userId: string, page?: string, limit?: string): Promise<{
        data: import("./dto/payment-response.dto").PaymentResponseDto[];
        total: number;
        page: number;
        limit: number;
    }>;
}
