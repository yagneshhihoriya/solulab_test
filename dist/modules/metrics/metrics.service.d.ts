import { Repository } from 'typeorm';
import { Transaction } from '../payments/entities/transaction.entity';
export interface SystemMetrics {
    totalTransactions: number;
    successfulTransactions: number;
    failedTransactions: number;
    successRate: number;
    averageResponseTimeMs: number;
    transactionsByStatus: Record<string, number>;
    failureBreakdown: Record<string, number>;
    uptime: string;
}
export declare class MetricsService {
    private readonly transactionRepository;
    private readonly startTime;
    constructor(transactionRepository: Repository<Transaction>);
    getMetrics(): Promise<SystemMetrics>;
    private formatUptime;
}
