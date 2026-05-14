import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  ParseUUIDPipe,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { Request } from 'express';

@Controller('payments')
@UseGuards(AuthGuard('jwt'))
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  async createPayment(
    @CurrentUser('id') userId: string,
    @Body() createPaymentDto: CreatePaymentDto,
    @Req() request: Request,
  ) {
    const correlationId = (request as any).correlationId || 'unknown';
    return this.paymentsService.createPayment(
      userId,
      createPaymentDto,
      correlationId,
    );
  }

  @Get(':id')
  async getPayment(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) transactionId: string,
  ) {
    return this.paymentsService.getPayment(userId, transactionId);
  }

  @Get()
  async getUserPayments(
    @CurrentUser('id') userId: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '20',
  ) {
    return this.paymentsService.getUserPayments(
      userId,
      parseInt(page, 10) || 1,
      Math.min(parseInt(limit, 10) || 20, 100),
    );
  }
}
