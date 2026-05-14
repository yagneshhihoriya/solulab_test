import { Module } from '@nestjs/common';
import { RetryService } from './retry.service';
import { BankModule } from '../bank/bank.module';

@Module({
  imports: [BankModule],
  providers: [RetryService],
  exports: [RetryService],
})
export class RetryModule {}
