import { Injectable, Logger } from '@nestjs/common';
import {
  MockBankService,
  BankResponse,
  BankErrorCode,
  isRetryableError,
} from '../bank/mock-bank.service';

export interface RetryResult {
  finalResponse: BankResponse;
  totalAttempts: number;
  wasRetried: boolean;
}

@Injectable()
export class RetryService {
  private readonly logger = new Logger(RetryService.name);

  private readonly MAX_RETRIES = 3;
  private readonly BASE_DELAY_MS = 500;
  private readonly MAX_DELAY_MS = 10000;
  private readonly JITTER_MAX_MS = 500;

  constructor(private readonly mockBankService: MockBankService) {}

  async executeWithRetry(
    cardToken: string,
    amount: number,
    currency: string,
    transactionId: string,
    correlationId: string,
  ): Promise<RetryResult> {
    let lastResponse: BankResponse | null = null;
    let attempt = 0;

    while (attempt <= this.MAX_RETRIES) {
      try {
        const response = await this.mockBankService.processPayment(
          cardToken,
          amount,
          currency,
        );

        lastResponse = response;

        if (
          response.success ||
          (response.errorCode && !isRetryableError(response.errorCode))
        ) {
          return {
            finalResponse: response,
            totalAttempts: attempt + 1,
            wasRetried: attempt > 0,
          };
        }

        if (attempt < this.MAX_RETRIES) {
          const delay = this.calculateDelay(attempt);

          this.logger.warn(
            JSON.stringify({
              eventType: 'RETRY_ATTEMPT',
              transactionId,
              correlationId,
              attempt: attempt + 1,
              maxRetries: this.MAX_RETRIES,
              errorCode: response.errorCode,
              errorMessage: response.errorMessage,
              nextRetryDelayMs: delay,
            }),
          );

          await this.delay(delay);
        } else {
          this.logger.error(
            JSON.stringify({
              eventType: 'RETRY_EXHAUSTED',
              transactionId,
              correlationId,
              totalAttempts: attempt + 1,
              lastErrorCode: response.errorCode,
              lastErrorMessage: response.errorMessage,
            }),
          );
        }

        attempt++;
      } catch (error) {
        this.logger.error(
          JSON.stringify({
            eventType: 'RETRY_CONNECTION_ERROR',
            transactionId,
            correlationId,
            attempt: attempt + 1,
            error: error instanceof Error ? error.message : 'Unknown error',
          }),
        );

        if (attempt < this.MAX_RETRIES) {
          const delay = this.calculateDelay(attempt);
          await this.delay(delay);
        }

        lastResponse = {
          success: false,
          errorCode: BankErrorCode.NETWORK_TIMEOUT,
          errorMessage: 'Connection error during bank API call',
          responseTimeMs: 0,
        };

        attempt++;
      }
    }

    return {
      finalResponse: lastResponse!,
      totalAttempts: attempt,
      wasRetried: true,
    };
  }

  private calculateDelay(attempt: number): number {
    const exponentialDelay = this.BASE_DELAY_MS * Math.pow(2, attempt);
    const jitter = Math.random() * this.JITTER_MAX_MS;
    return Math.min(exponentialDelay + jitter, this.MAX_DELAY_MS);
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
