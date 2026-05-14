import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Transaction } from './entities/transaction.entity';
import { TransactionHistory } from './entities/transaction-history.entity';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { CardsModule } from '../cards/cards.module';
import { RetryModule } from '../retry/retry.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Transaction, TransactionHistory]),
    CardsModule,
    RetryModule,
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
