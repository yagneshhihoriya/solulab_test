import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Card } from '../../cards/entities/card.entity';
import { TransactionHistory } from './transaction-history.entity';

export enum TransactionStatus {
  INITIATED = 'INITIATED',
  PROCESSING = 'PROCESSING',
  AUTHORIZED = 'AUTHORIZED',
  CAPTURED = 'CAPTURED',
  FAILED = 'FAILED',
  RETRYING = 'RETRYING',
}

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, (user) => user.transactions)
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'uuid', name: 'card_id' })
  cardId!: string;

  @ManyToOne(() => Card, (card) => card.transactions)
  @JoinColumn({ name: 'card_id' })
  card!: Card;

  @Index({ unique: true })
  @Column({
    type: 'varchar',
    length: 255,
    unique: true,
    name: 'idempotency_key',
  })
  idempotencyKey!: string;

  @Column({
    type: 'enum',
    enum: TransactionStatus,
    default: TransactionStatus.INITIATED,
  })
  status!: TransactionStatus;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount!: number;

  @Column({ type: 'varchar', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description!: string | null;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
    name: 'authorization_code',
  })
  authorizationCode!: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true, name: 'error_code' })
  errorCode!: string | null;

  @Column({
    type: 'varchar',
    length: 500,
    nullable: true,
    name: 'error_message',
  })
  errorMessage!: string | null;

  @Column({ type: 'int', default: 0, name: 'retry_count' })
  retryCount!: number;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, any> | null;

  @OneToMany(() => TransactionHistory, (history) => history.transaction, {
    cascade: true,
  })
  history!: TransactionHistory[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
