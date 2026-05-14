import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Transaction } from '../payments/entities/transaction.entity';
import { MetricsController } from './metrics.controller';
import { MetricsService } from './metrics.service';

@Module({
  imports: [TypeOrmModule.forFeature([Transaction])],
  controllers: [MetricsController],
  providers: [MetricsService],
})
export class MetricsModule {}
