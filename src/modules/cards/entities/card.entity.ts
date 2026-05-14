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
import { Transaction } from '../../payments/entities/transaction.entity';

@Entity('cards')
export class Card {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, (user) => user.cards)
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'text', name: 'encrypted_card_number' })
  encryptedCardNumber!: string;

  @Column({ type: 'varchar', length: 4, name: 'card_number_last_four' })
  cardNumberLastFour!: string;

  @Column({ type: 'varchar', length: 255, name: 'cardholder_name' })
  cardholderName!: string;

  @Column({ type: 'varchar', length: 2, name: 'expiry_month' })
  expiryMonth!: string;

  @Column({ type: 'varchar', length: 4, name: 'expiry_year' })
  expiryYear!: string;

  @Column({ type: 'text', name: 'encrypted_cvv' })
  encryptedCvv!: string;

  @Column({ type: 'varchar', length: 20, name: 'card_brand' })
  cardBrand!: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 255, unique: true })
  token!: string;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;

  @OneToMany(() => Transaction, (transaction) => transaction.card)
  transactions!: Transaction[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
