import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';

export enum BankErrorCode {
  INSUFFICIENT_FUNDS = 'INSUFFICIENT_FUNDS',
  INVALID_CARD = 'INVALID_CARD',
  CARD_EXPIRED = 'CARD_EXPIRED',
  NETWORK_TIMEOUT = 'NETWORK_TIMEOUT',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
}

export interface BankResponse {
  success: boolean;
  authorizationCode?: string;
  errorCode?: BankErrorCode;
  errorMessage?: string;
  responseTimeMs: number;
}

export function isRetryableError(errorCode: BankErrorCode): boolean {
  const retryableErrors: BankErrorCode[] = [
    BankErrorCode.NETWORK_TIMEOUT,
    BankErrorCode.RATE_LIMIT_EXCEEDED,
  ];
  return retryableErrors.includes(errorCode);
}

@Injectable()
export class MockBankService {
  private readonly logger = new Logger(MockBankService.name);

  async processPayment(
    _cardToken: string,
    _amount: number,
    _currency: string,
  ): Promise<BankResponse> {
    // Simulate variable response time (100ms - 3000ms)
    const responseTime = Math.floor(Math.random() * 2900) + 100;
    await this.delay(responseTime);

    // Generate outcome based on probability distribution
    const random = Math.random() * 100;

    let response: BankResponse;

    if (random < 85) {
      // 85% - Success
      const authCode = `AUTH_${randomUUID().replace(/-/g, '').substring(0, 12).toUpperCase()}`;
      response = {
        success: true,
        authorizationCode: authCode,
        responseTimeMs: responseTime,
      };
    } else if (random < 93) {
      // 8% - Insufficient funds
      response = {
        success: false,
        errorCode: BankErrorCode.INSUFFICIENT_FUNDS,
        errorMessage: 'Insufficient funds in the account',
        responseTimeMs: responseTime,
      };
    } else if (random < 95) {
      // 2% - Invalid card
      response = {
        success: false,
        errorCode: BankErrorCode.INVALID_CARD,
        errorMessage: 'The card number is invalid or not recognized',
        responseTimeMs: responseTime,
      };
    } else if (random < 97) {
      // 2% - Card expired
      response = {
        success: false,
        errorCode: BankErrorCode.CARD_EXPIRED,
        errorMessage: 'The card has expired',
        responseTimeMs: responseTime,
      };
    } else if (random < 99) {
      // 2% - Network timeout
      response = {
        success: false,
        errorCode: BankErrorCode.NETWORK_TIMEOUT,
        errorMessage: 'The request to the card network timed out',
        responseTimeMs: responseTime,
      };
    } else {
      // 1% - Rate limit exceeded
      response = {
        success: false,
        errorCode: BankErrorCode.RATE_LIMIT_EXCEEDED,
        errorMessage: 'Too many requests to the card network',
        responseTimeMs: responseTime,
      };
    }

    this.logger.log(
      JSON.stringify({
        eventType: 'BANK_RESPONSE',
        success: response.success,
        errorCode: response.errorCode || null,
        responseTimeMs: responseTime,
      }),
    );

    return response;
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
