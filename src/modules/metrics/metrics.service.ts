import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Transaction,
  TransactionStatus,
} from '../payments/entities/transaction.entity';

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

@Injectable()
export class MetricsService {
  private readonly startTime = Date.now();

  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
  ) {}

  async getMetrics(): Promise<SystemMetrics> {
    // Total transactions
    const totalTransactions = await this.transactionRepository.count();

    // Successful transactions (CAPTURED)
    const successfulTransactions = await this.transactionRepository.count({
      where: { status: TransactionStatus.CAPTURED },
    });

    // Failed transactions
    const failedTransactions = await this.transactionRepository.count({
      where: { status: TransactionStatus.FAILED },
    });

    // Success rate
    const completedTransactions = successfulTransactions + failedTransactions;
    const successRate =
      completedTransactions > 0
        ? parseFloat(
            ((successfulTransactions / completedTransactions) * 100).toFixed(2),
          )
        : 0;

    // Transactions by status
    const statusCounts = await this.transactionRepository
      .createQueryBuilder('t')
      .select('t.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('t.status')
      .getRawMany();

    const transactionsByStatus: Record<string, number> = {};
    statusCounts.forEach((row: { status: string; count: string }) => {
      transactionsByStatus[row.status] = parseInt(row.count, 10);
    });

    // Failure breakdown by error code
    const failureCounts = await this.transactionRepository
      .createQueryBuilder('t')
      .select('t.error_code', 'errorCode')
      .addSelect('COUNT(*)', 'count')
      .where('t.status = :status', { status: TransactionStatus.FAILED })
      .andWhere('t.error_code IS NOT NULL')
      .groupBy('t.error_code')
      .getRawMany();

    const failureBreakdown: Record<string, number> = {};
    failureCounts.forEach((row: { errorCode: string; count: string }) => {
      failureBreakdown[row.errorCode] = parseInt(row.count, 10);
    });

    // Average response time (based on transaction duration from created_at to updated_at)
    const avgResult = await this.transactionRepository
      .createQueryBuilder('t')
      .select(
        'AVG(EXTRACT(EPOCH FROM (t.updated_at - t.created_at)) * 1000)',
        'avgMs',
      )
      .where('t.status IN (:...statuses)', {
        statuses: [TransactionStatus.CAPTURED, TransactionStatus.FAILED],
      })
      .getRawOne();

    const averageResponseTimeMs = avgResult?.avgMs
      ? parseFloat(parseFloat(avgResult.avgMs).toFixed(1))
      : 0;

    // Uptime
    const uptimeMs = Date.now() - this.startTime;
    const uptime = this.formatUptime(uptimeMs);

    return {
      totalTransactions,
      successfulTransactions,
      failedTransactions,
      successRate,
      averageResponseTimeMs,
      transactionsByStatus,
      failureBreakdown,
      uptime,
    };
  }

  private formatUptime(ms: number): string {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    const h = hours % 24;
    const m = minutes % 60;
    const s = seconds % 60;

    const parts: string[] = [];
    if (days > 0) parts.push(`${days}d`);
    if (h > 0) parts.push(`${h}h`);
    if (m > 0) parts.push(`${m}m`);
    if (s > 0 || parts.length === 0) parts.push(`${s}s`);

    return parts.join(' ');
  }
}
