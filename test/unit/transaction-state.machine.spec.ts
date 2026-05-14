import { TransactionStatus } from '../../src/modules/payments/entities/transaction.entity';
import {
  validateTransition,
  isTerminalState,
} from '../../src/modules/payments/state-machine/transaction-state.machine';

describe('Transaction State Machine', () => {
  describe('validateTransition', () => {
    // Valid transitions
    it('should allow INITIATED → PROCESSING', () => {
      expect(() =>
        validateTransition(
          TransactionStatus.INITIATED,
          TransactionStatus.PROCESSING,
        ),
      ).not.toThrow();
    });

    it('should allow PROCESSING → AUTHORIZED', () => {
      expect(() =>
        validateTransition(
          TransactionStatus.PROCESSING,
          TransactionStatus.AUTHORIZED,
        ),
      ).not.toThrow();
    });

    it('should allow PROCESSING → FAILED', () => {
      expect(() =>
        validateTransition(
          TransactionStatus.PROCESSING,
          TransactionStatus.FAILED,
        ),
      ).not.toThrow();
    });

    it('should allow PROCESSING → RETRYING', () => {
      expect(() =>
        validateTransition(
          TransactionStatus.PROCESSING,
          TransactionStatus.RETRYING,
        ),
      ).not.toThrow();
    });

    it('should allow AUTHORIZED → CAPTURED', () => {
      expect(() =>
        validateTransition(
          TransactionStatus.AUTHORIZED,
          TransactionStatus.CAPTURED,
        ),
      ).not.toThrow();
    });

    it('should allow RETRYING → PROCESSING', () => {
      expect(() =>
        validateTransition(
          TransactionStatus.RETRYING,
          TransactionStatus.PROCESSING,
        ),
      ).not.toThrow();
    });

    it('should allow RETRYING → FAILED', () => {
      expect(() =>
        validateTransition(
          TransactionStatus.RETRYING,
          TransactionStatus.FAILED,
        ),
      ).not.toThrow();
    });

    // Invalid transitions
    it('should reject CAPTURED → any (terminal state)', () => {
      expect(() =>
        validateTransition(
          TransactionStatus.CAPTURED,
          TransactionStatus.INITIATED,
        ),
      ).toThrow('Invalid state transition');
    });

    it('should reject FAILED → any (terminal state)', () => {
      expect(() =>
        validateTransition(
          TransactionStatus.FAILED,
          TransactionStatus.PROCESSING,
        ),
      ).toThrow('Invalid state transition');
    });

    it('should reject INITIATED → CAPTURED (skip states)', () => {
      expect(() =>
        validateTransition(
          TransactionStatus.INITIATED,
          TransactionStatus.CAPTURED,
        ),
      ).toThrow('Invalid state transition');
    });

    it('should reject INITIATED → FAILED', () => {
      expect(() =>
        validateTransition(
          TransactionStatus.INITIATED,
          TransactionStatus.FAILED,
        ),
      ).toThrow('Invalid state transition');
    });

    it('should reject AUTHORIZED → FAILED', () => {
      expect(() =>
        validateTransition(
          TransactionStatus.AUTHORIZED,
          TransactionStatus.FAILED,
        ),
      ).toThrow('Invalid state transition');
    });

    it('should reject PROCESSING → CAPTURED (must go through AUTHORIZED)', () => {
      expect(() =>
        validateTransition(
          TransactionStatus.PROCESSING,
          TransactionStatus.CAPTURED,
        ),
      ).toThrow('Invalid state transition');
    });
  });

  describe('isTerminalState', () => {
    it('should return true for CAPTURED', () => {
      expect(isTerminalState(TransactionStatus.CAPTURED)).toBe(true);
    });

    it('should return true for FAILED', () => {
      expect(isTerminalState(TransactionStatus.FAILED)).toBe(true);
    });

    it('should return false for INITIATED', () => {
      expect(isTerminalState(TransactionStatus.INITIATED)).toBe(false);
    });

    it('should return false for PROCESSING', () => {
      expect(isTerminalState(TransactionStatus.PROCESSING)).toBe(false);
    });

    it('should return false for AUTHORIZED', () => {
      expect(isTerminalState(TransactionStatus.AUTHORIZED)).toBe(false);
    });

    it('should return false for RETRYING', () => {
      expect(isTerminalState(TransactionStatus.RETRYING)).toBe(false);
    });
  });
});
