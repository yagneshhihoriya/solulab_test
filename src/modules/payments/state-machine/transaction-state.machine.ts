import { BadRequestException } from '@nestjs/common';
import { TransactionStatus } from '../entities/transaction.entity';

const VALID_TRANSITIONS: Record<TransactionStatus, TransactionStatus[]> = {
  [TransactionStatus.INITIATED]: [TransactionStatus.PROCESSING],
  [TransactionStatus.PROCESSING]: [
    TransactionStatus.AUTHORIZED,
    TransactionStatus.FAILED,
    TransactionStatus.RETRYING,
  ],
  [TransactionStatus.AUTHORIZED]: [TransactionStatus.CAPTURED],
  [TransactionStatus.CAPTURED]: [], // Terminal state
  [TransactionStatus.FAILED]: [], // Terminal state
  [TransactionStatus.RETRYING]: [
    TransactionStatus.PROCESSING,
    TransactionStatus.FAILED,
  ],
};

export function validateTransition(
  from: TransactionStatus,
  to: TransactionStatus,
): void {
  const allowedTransitions = VALID_TRANSITIONS[from];

  if (!allowedTransitions || !allowedTransitions.includes(to)) {
    throw new BadRequestException(
      `Invalid state transition: ${from} → ${to}. Allowed transitions from ${from}: [${allowedTransitions?.join(', ') || 'none'}]`,
    );
  }
}

export function isTerminalState(status: TransactionStatus): boolean {
  return (
    status === TransactionStatus.CAPTURED || status === TransactionStatus.FAILED
  );
}
