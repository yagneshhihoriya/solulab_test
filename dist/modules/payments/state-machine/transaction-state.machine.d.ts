import { TransactionStatus } from '../entities/transaction.entity';
export declare function validateTransition(from: TransactionStatus, to: TransactionStatus): void;
export declare function isTerminalState(status: TransactionStatus): boolean;
