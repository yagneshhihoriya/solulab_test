import { Test, TestingModule } from '@nestjs/testing';
import { RetryService } from '../../src/modules/retry/retry.service';
import {
  MockBankService,
  BankErrorCode,
} from '../../src/modules/bank/mock-bank.service';

describe('RetryService', () => {
  let retryService: RetryService;
  let mockBankService: Partial<MockBankService>;

  beforeEach(async () => {
    mockBankService = {
      processPayment: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RetryService,
        { provide: MockBankService, useValue: mockBankService },
      ],
    }).compile();

    retryService = module.get<RetryService>(RetryService);
  });

  it('should return immediately on success', async () => {
    (mockBankService.processPayment as jest.Mock).mockResolvedValue({
      success: true,
      authorizationCode: 'AUTH_123',
      responseTimeMs: 100,
    });

    const result = await retryService.executeWithRetry(
      'tok_123',
      100,
      'USD',
      'txn_1',
      'corr_1',
    );

    expect(result.finalResponse.success).toBe(true);
    expect(result.totalAttempts).toBe(1);
    expect(result.wasRetried).toBe(false);
    expect(mockBankService.processPayment).toHaveBeenCalledTimes(1);
  });

  it('should not retry on permanent failures (INSUFFICIENT_FUNDS)', async () => {
    (mockBankService.processPayment as jest.Mock).mockResolvedValue({
      success: false,
      errorCode: BankErrorCode.INSUFFICIENT_FUNDS,
      errorMessage: 'Insufficient funds',
      responseTimeMs: 100,
    });

    const result = await retryService.executeWithRetry(
      'tok_123',
      100,
      'USD',
      'txn_1',
      'corr_1',
    );

    expect(result.finalResponse.success).toBe(false);
    expect(result.totalAttempts).toBe(1);
    expect(result.wasRetried).toBe(false);
    expect(mockBankService.processPayment).toHaveBeenCalledTimes(1);
  });

  it('should not retry on INVALID_CARD', async () => {
    (mockBankService.processPayment as jest.Mock).mockResolvedValue({
      success: false,
      errorCode: BankErrorCode.INVALID_CARD,
      errorMessage: 'Invalid card',
      responseTimeMs: 100,
    });

    const result = await retryService.executeWithRetry(
      'tok_123',
      100,
      'USD',
      'txn_1',
      'corr_1',
    );

    expect(result.totalAttempts).toBe(1);
    expect(mockBankService.processPayment).toHaveBeenCalledTimes(1);
  });

  it('should not retry on CARD_EXPIRED', async () => {
    (mockBankService.processPayment as jest.Mock).mockResolvedValue({
      success: false,
      errorCode: BankErrorCode.CARD_EXPIRED,
      errorMessage: 'Card expired',
      responseTimeMs: 100,
    });

    const result = await retryService.executeWithRetry(
      'tok_123',
      100,
      'USD',
      'txn_1',
      'corr_1',
    );

    expect(result.totalAttempts).toBe(1);
    expect(mockBankService.processPayment).toHaveBeenCalledTimes(1);
  });

  it('should retry on NETWORK_TIMEOUT and eventually succeed', async () => {
    (mockBankService.processPayment as jest.Mock)
      .mockResolvedValueOnce({
        success: false,
        errorCode: BankErrorCode.NETWORK_TIMEOUT,
        errorMessage: 'Timeout',
        responseTimeMs: 3000,
      })
      .mockResolvedValueOnce({
        success: true,
        authorizationCode: 'AUTH_456',
        responseTimeMs: 200,
      });

    const result = await retryService.executeWithRetry(
      'tok_123',
      100,
      'USD',
      'txn_1',
      'corr_1',
    );

    expect(result.finalResponse.success).toBe(true);
    expect(result.totalAttempts).toBe(2);
    expect(result.wasRetried).toBe(true);
    expect(mockBankService.processPayment).toHaveBeenCalledTimes(2);
  });

  it('should retry on RATE_LIMIT_EXCEEDED', async () => {
    (mockBankService.processPayment as jest.Mock)
      .mockResolvedValueOnce({
        success: false,
        errorCode: BankErrorCode.RATE_LIMIT_EXCEEDED,
        errorMessage: 'Rate limited',
        responseTimeMs: 100,
      })
      .mockResolvedValueOnce({
        success: true,
        authorizationCode: 'AUTH_789',
        responseTimeMs: 150,
      });

    const result = await retryService.executeWithRetry(
      'tok_123',
      100,
      'USD',
      'txn_1',
      'corr_1',
    );

    expect(result.finalResponse.success).toBe(true);
    expect(result.totalAttempts).toBe(2);
    expect(result.wasRetried).toBe(true);
  });

  it('should fail after max 3+1 attempts for retryable errors', async () => {
    (mockBankService.processPayment as jest.Mock).mockResolvedValue({
      success: false,
      errorCode: BankErrorCode.NETWORK_TIMEOUT,
      errorMessage: 'Timeout',
      responseTimeMs: 3000,
    });

    const result = await retryService.executeWithRetry(
      'tok_123',
      100,
      'USD',
      'txn_1',
      'corr_1',
    );

    expect(result.finalResponse.success).toBe(false);
    expect(result.totalAttempts).toBe(4); // 1 initial + 3 retries
    expect(result.wasRetried).toBe(true);
    expect(mockBankService.processPayment).toHaveBeenCalledTimes(4);
  });
});
