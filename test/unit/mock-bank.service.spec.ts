import {
  BankErrorCode,
  isRetryableError,
} from '../../src/modules/bank/mock-bank.service';

describe('Mock Bank Service', () => {
  describe('isRetryableError', () => {
    it('should return true for NETWORK_TIMEOUT', () => {
      expect(isRetryableError(BankErrorCode.NETWORK_TIMEOUT)).toBe(true);
    });

    it('should return true for RATE_LIMIT_EXCEEDED', () => {
      expect(isRetryableError(BankErrorCode.RATE_LIMIT_EXCEEDED)).toBe(true);
    });

    it('should return false for INSUFFICIENT_FUNDS', () => {
      expect(isRetryableError(BankErrorCode.INSUFFICIENT_FUNDS)).toBe(false);
    });

    it('should return false for INVALID_CARD', () => {
      expect(isRetryableError(BankErrorCode.INVALID_CARD)).toBe(false);
    });

    it('should return false for CARD_EXPIRED', () => {
      expect(isRetryableError(BankErrorCode.CARD_EXPIRED)).toBe(false);
    });
  });

  describe('BankErrorCode enum', () => {
    it('should have all expected error codes', () => {
      expect(BankErrorCode.INSUFFICIENT_FUNDS).toBe('INSUFFICIENT_FUNDS');
      expect(BankErrorCode.INVALID_CARD).toBe('INVALID_CARD');
      expect(BankErrorCode.CARD_EXPIRED).toBe('CARD_EXPIRED');
      expect(BankErrorCode.NETWORK_TIMEOUT).toBe('NETWORK_TIMEOUT');
      expect(BankErrorCode.RATE_LIMIT_EXCEEDED).toBe('RATE_LIMIT_EXCEEDED');
    });
  });
});
